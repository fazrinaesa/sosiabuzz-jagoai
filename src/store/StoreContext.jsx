/* eslint-disable react-refresh/only-export-components --
   Standard React Context pattern: the provider and its hook belong together.
   Splitting them would only add indirection. */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react'
import { CREATOR, SEED_DONATIONS, SEED_PAYOUTS, PAYOUT_ACCOUNTS, DEFAULT_BANNED_WORDS, SERVICE_FEE_RATE } from '../lib/mockData'
import { uid, netAmount } from '../lib/format'
import { api, tokens } from '../lib/api'
import {
  mapAccount,
  mapBalance,
  mapCreator,
  mapDonation,
  mapPayout,
  mapSettings,
  toSettingsPayload,
} from '../lib/apiMappers'

const STORAGE_KEY = 'sosiabuzz-jagoai:v1'
const CHANNEL_NAME = 'sosiabuzz-jagoai'

/**
 * Mode API aktif hanya bila VITE_API_URL diisi. Tanpa itu aplikasi berjalan
 * penuh di localStorage (mode demo) — halaman publik & overlay tetap bisa
 * dipakai tanpa backend.
 */
const API_ENABLED = Boolean(import.meta.env.VITE_API_URL)

/* ------------------------------------------------------------------ */
/* Reducer                                                             */
/* ------------------------------------------------------------------ */

const initialState = {
  creator: CREATOR,
  donations: SEED_DONATIONS,
  payouts: SEED_PAYOUTS,
  payoutAccounts: PAYOUT_ACCOUNTS,
  // Target dukungan (PRD F-13). `target: 0` menyembunyikan angka target
  // tanpa menghapus judul — sama seperti perilaku SociaBuzz.
  goal: CREATOR.goal,
  settings: {
    minAmount: 5000,
    alertDuration: 8,
    autoApprove: false, // skip manual verification (needs a working webhook)
    soundEnabled: true,
    ttsEnabled: true,
    ttsMinAmount: 0,
    gifEnabled: true,
    profanityFilter: true,
    bannedWords: DEFAULT_BANNED_WORDS,
    overlayTheme: 'neon',
    overlayAnimation: 'slide',
    overlaySound: 'bell',
    overlayBackgroundColor: '#14213d',
    overlayBackgroundUrl: '',
    acceptMessage: true,
    requireName: true,
    serviceFeeBorneBy: 'creator', // creator | supporter
    emailNotifications: true,
    // --- tampilan halaman publik (dilihat pemberi donasi) ---
    pageCoverUrl: '',
    pageCoverColor: '#2f5bb7',
    pageSupportButtonText: 'Dukung sekarang',
    pageMessage: '',
    pageThankyouMessage: '',
    pageShowGoal: true,
    pageShowQuickAmounts: true,
    pageShowTrustBadges: true,
    pageCustomEnabled: false,
    pageCustomButtonText: 'Traktir Kopi',
    pageCustomItemName: 'Kopi',
    pageCustomItemImage: '',
    pageCustomItemPrice: 10_000,
    pageSupporterGoal: false,
    pageSupporterGoalTitle: '',
    pageSupporterGoalTarget: 0,
    pageSupporterGoalDesc: '',
  },
  blockedSupporters: [],
}

const withStatus = (donations, id, patch) =>
  donations.map((d) => (d.id === id ? { ...d, ...patch } : d))

function reducer(state, action) {
  switch (action.type) {
    case 'hydrate':
      return { ...state, ...action.payload }

    // payload carries the id minted by the API layer — never re-mint it here,
    // or the caller's reference points at a donation that doesn't exist.
    case 'createDonation':
      return { ...state, donations: [action.payload, ...state.donations] }

    case 'claimPaid':
      return {
        ...state,
        donations: withStatus(state.donations, action.id, {
          status: state.settings.autoApprove ? 'verified' : 'review',
          paidAt: new Date().toISOString(),
        }),
      }

    case 'verify':
      return {
        ...state,
        donations: state.donations.map((d) =>
          d.id === action.id
            ? { ...d, status: 'verified', paidAt: d.paidAt ?? new Date().toISOString() }
            : d,
        ),
      }

    case 'reject':
      return { ...state, donations: withStatus(state.donations, action.id, { status: 'rejected' }) }

    case 'expire':
      return { ...state, donations: withStatus(state.donations, action.id, { status: 'expired' }) }

    case 'updateSettings':
      return { ...state, settings: { ...state.settings, ...action.payload } }

    case 'updateCreator':
      return { ...state, creator: { ...state.creator, ...action.payload } }

    // Pesan pendukung disembunyikan dari halaman publik & overlay, tapi tetap
    // tersimpan untuk audit (PRD F-07).
    case 'toggleMessage':
      return {
        ...state,
        donations: state.donations.map((d) =>
          d.id === action.id ? { ...d, messageVisible: d.messageVisible === false } : d,
        ),
      }

    case 'replyMessage':
      return {
        ...state,
        donations: state.donations.map((d) =>
          d.id === action.id ? { ...d, reply: action.reply, repliedAt: new Date().toISOString() } : d,
        ),
      }

    case 'toggleBlockSupporter':
      return {
        ...state,
        blockedSupporters: state.blockedSupporters.includes(action.name)
          ? state.blockedSupporters.filter((n) => n !== action.name)
          : [...state.blockedSupporters, action.name],
      }

    // Target dukungan (PRD F-13). Ditulis ke dua tempat: `goal` untuk console,
    // dan `creator.goal` agar halaman publik tetap membacanya tanpa perubahan.
    case 'updateGoal': {
      const goal = { ...state.goal, ...action.payload }
      return { ...state, goal, creator: { ...state.creator, goal } }
    }

    case 'createPayout': {
      const account = state.payoutAccounts.find((a) => a.id === action.accountId)
      const payout = {
        id: uid('po'),
        amount: action.amount,
        fee: action.fee,
        account: account ? `${account.bank} · ${account.number}` : '—',
        status: 'processing',
        createdAt: new Date().toISOString(),
        completedAt: null,
      }
      return { ...state, payouts: [payout, ...state.payouts] }
    }

    case 'addPayoutAccount': {
      const { type, bank, number, holder } = action.payload
      const account = {
        id: uid('acc'),
        type: type || 'bank',
        bank: bank || '',
        number,
        holder,
        verified: false,
        isDefault: state.payoutAccounts.length === 0,
      }
      return { ...state, payoutAccounts: [...state.payoutAccounts, account] }
    }

    case 'reset':
      return initialState

    default:
      return state
  }
}

/* ------------------------------------------------------------------ */
/* Persistence (demo mode)                                             */
/* ------------------------------------------------------------------ */

const loadState = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (!parsed) return initialState
    return {
      ...initialState,
      ...parsed,
      settings: { ...initialState.settings, ...parsed.settings },
    }
  } catch {
    return initialState
  }
}

/* ------------------------------------------------------------------ */
/* Context                                                             */
/* ------------------------------------------------------------------ */

const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)
  const channelRef = useRef(null)
  const lastWrittenRef = useRef(null)

  // api mode: 'idle' -> 'loading' -> 'ready' | 'demo' (fallback bila backend mati)
  const [mode, setMode] = useState(API_ENABLED && tokens.hasSession ? 'loading' : 'demo')
  const [loggedIn, setLoggedIn] = useState(tokens.hasSession)
  const [authError, setAuthError] = useState(null)

  // Outbound channel to the OBS overlay (separate tab / Browser Source).
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const ch = new BroadcastChannel(CHANNEL_NAME)
    channelRef.current = ch
    return () => ch.close()
  }, [])

  // Persist, guarded against the cross-tab ping-pong: if this exact serialized
  // value just arrived from another tab, don't write it back.
  useEffect(() => {
    if (mode !== 'demo') return
    try {
      const serialized = JSON.stringify(state)
      if (lastWrittenRef.current === serialized) return
      lastWrittenRef.current = serialized
      localStorage.setItem(STORAGE_KEY, serialized)
    } catch {
      /* quota — ignore in prototype */
    }
  }, [state, mode])

  // Cross-tab hydration (demo only).
  useEffect(() => {
    if (mode !== 'demo') return
    const onStorage = (e) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return
      try {
        lastWrittenRef.current = e.newValue
        dispatch({ type: 'hydrate', payload: JSON.parse(e.newValue) })
      } catch {
        /* ignore malformed payloads */
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [mode])

  /* ---------------- API hydration ---------------- */

  const loadFromApi = useCallback(async () => {
    const [me, donationsRes, balanceRes, payoutsRes, accountsRes, goalsRes, supportersRes] =
      await Promise.all([
        api.me(),
        api.donations({ per_page: 100 }),
        api.balance(),
        api.payouts(),
        api.payoutAccounts(),
        api.goals(),
        api.supporters(),
      ])

    const activeGoal = goalsRes.data?.[0]
    const donationRows = [...donationsRes.data]
    const totalPages = Math.ceil((donationsRes.meta?.total ?? donationRows.length) / 100)
    for (let page = 2; page <= totalPages; page += 1) {
      const next = await api.donations({ page, per_page: 100 })
      donationRows.push(...next.data)
    }

    dispatch({
      type: 'hydrate',
      payload: {
        creator: mapCreator(me.data),
        settings: { ...initialState.settings, ...mapSettings(me.data.settings) },
        donations: donationRows.map(mapDonation),
        payouts: payoutsRes.data.map(mapPayout),
        payoutAccounts: accountsRes.data.map(mapAccount),
        // Jangan jatuh ke seed: kalau kreator belum membuat target, tampilkan
        // kosong — lebih baik "belum ada target" daripada judul karangan.
        goal: {
          title: activeGoal?.title ?? '',
          description: activeGoal?.description ?? '',
          target: activeGoal?.target_amount ?? 0,
          current: activeGoal?.current_amount ?? 0,
        },
        blockedSupporters: (supportersRes.data ?? [])
          .filter((s) => s.is_blocked)
          .map((s) => s.name),
      },
    })
    return mapBalance(balanceRes.data)
  }, [])

  const [remoteBalance, setRemoteBalance] = useState(null)

  const refresh = useCallback(async () => {
    if (mode !== 'ready') return
    const bal = await loadFromApi()
    setRemoteBalance(bal)
  }, [mode, loadFromApi])

  // Hydrate once on mount when a session exists.
  useEffect(() => {
    if (!API_ENABLED || !tokens.hasSession) return
    let cancelled = false
    ;(async () => {
      try {
        await loadFromApi()
        if (!cancelled) {
          setMode('ready')
          setLoggedIn(true)
        }
      } catch {
        // Backend tidak tersedia — jangan biarkan aplikasi kosong.
        if (!cancelled) {
          setMode('demo')
          setLoggedIn(false)
          tokens.clear()
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [loadFromApi])

  /* ---------------- auth actions ---------------- */

  const login = useCallback(
    async (email, password) => {
      setAuthError(null)
      try {
        const data = await api.login(email, password)
        setLoggedIn(true)
        const bal = await loadFromApi()
        setRemoteBalance(bal)
        setMode('ready')
        return data
      } catch (err) {
        setAuthError(err.message || 'Gagal masuk')
        throw err
      }
    },
    [loadFromApi],
  )

  const register = useCallback(async (email, password, displayName) => {
    setAuthError(null)
    return api.register({ email, password, display_name: displayName })
  }, [])

  const googleLogin = useCallback(
    async (code) => {
      setAuthError(null)
      try {
        const data = await api.googleLogin(code)
        setLoggedIn(true)
        const bal = await loadFromApi()
        setRemoteBalance(bal)
        setMode('ready')
        return data
      } catch (err) {
        setAuthError(err.message || 'Gagal masuk dengan Google')
        throw err
      }
    },
    [loadFromApi],
  )

  const logout = useCallback(async () => {
    await api.logout()
    setLoggedIn(false)
    setRemoteBalance(null)
    setMode('demo')
    dispatch({ type: 'reset' })
  }, [])

  /* ---------------- unified api surface ---------------- */

  const apiSurface = useMemo(() => {
    const broadcast = (donation) =>
      channelRef.current?.postMessage({ type: 'alert', donation })

    const find = (id) => state.donations.find((d) => d.id === id)
    const live = mode === 'ready'

    // `current` pada target harus mengikuti dukungan terverifikasi, bukan angka
    // statis dari seed — kalau tidak, halaman publik & dashboard menampilkan
    // progres yang tidak pernah berubah (PRD F-13).
    const collected = state.donations
      .filter((d) => d.status === 'verified')
      .reduce((s, d) => s + d.amount, 0)
    const goal = { ...state.goal, current: collected }
    const creator = { ...state.creator, goal }

    return {
      creator,
      donations: state.donations,
      settings: state.settings,
      payouts: state.payouts,
      payoutAccounts: state.payoutAccounts,
      blockedSupporters: state.blockedSupporters,
      goal,
      mode,
      apiEnabled: API_ENABLED,

      auth: {
        loggedIn,
        error: authError,
        login,
        register,
        googleLogin,
        logout,
        refresh,
      },

      // --- viewer
      createDonation: async (payload) => {
        if (live) {
          const key = uid('idem')
          const { data } = await api.createDonation(
            {
              handle: creator.handle,
              amount: payload.amount,
              supporter_name: payload.name,
              message: payload.message || null,
              is_anonymous: Boolean(payload.isAnonymous),
            },
            key,
          )
          const donation = {
            id: data.donation_id,
            name: payload.name,
            amount: data.amount,
            message: payload.message,
            status: data.status,
            createdAt: new Date().toISOString(),
            paidAt: null,
            shownAt: null,
            method: 'QRIS',
            isAnonymous: Boolean(payload.isAnonymous),
            messageVisible: true,
            checkoutUrl: data.checkout_url,
            expiresAt: data.expires_at,
          }
          dispatch({ type: 'createDonation', payload: donation })
          return donation
        }

        const donation = {
          id: uid('don'),
          status: 'pending',
          createdAt: new Date().toISOString(),
          paidAt: null,
          shownAt: null,
          method: 'QRIS',
          messageVisible: true,
          ...payload,
        }
        dispatch({ type: 'createDonation', payload: donation })
        return donation
      },

      claimPaid: async (id) => {
        if (live) {
          const { data } = await api.donationStatus(id)
          if (data.status !== 'pending') await refresh()
          return data.status
        }
        return dispatch({ type: 'claimPaid', id })
      },

      // --- moderator
      verify: async (id) => {
        if (live) {
          await api.reviewDonation(id, 'accept')
          await refresh()
          const d = find(id)
          if (d) broadcast({ ...d, status: 'verified' })
          return
        }
        dispatch({ type: 'verify', id })
        const d = find(id)
        if (d) broadcast({ ...d, status: 'verified' })
      },

      reject: async (id) => {
        if (live) {
          await api.reviewDonation(id, 'reject')
          await refresh()
          return
        }
        dispatch({ type: 'reject', id })
      },

      expire: (id) => dispatch({ type: 'expire', id }),

      replay: (id) => {
        const d = find(id)
        if (d) broadcast(d)
      },

      // Profil kreator (nama + bio). Mode demo cukup di state lokal.
      updateProfile: async (payload) => {
        if (live) {
          const response = await api.updateMe({
            display_name: payload.displayName,
            bio: payload.bio,
            avatar_url: payload.avatarUrl,
            handle: payload.handle,
          })
          if (payload.handle && response.data?.handle !== payload.handle) {
            throw new Error('FastAPI yang berjalan belum mendukung perubahan username. Jalankan backend terbaru.')
          }
          await refresh()
        } else {
          dispatch({ type: 'updateCreator', payload })
        }
      },

      updateSettings: async (payload) => {
        if (live) {
          const body = toSettingsPayload(payload)
          if (Object.keys(body).length) await api.updateSettings(body)
          await refresh()
        }
        dispatch({ type: 'updateSettings', payload })
      },

      toggleMessage: async (id) => {
        if (live) {
          const d = find(id)
          await api.toggleMessage(id, d?.messageVisible === false)
          await refresh()
          return
        }
        dispatch({ type: 'toggleMessage', id })
      },

      replyMessage: async (id, reply) => {
        if (live) {
          await api.replyMessage(id, reply)
          await refresh()
          return
        }
        dispatch({ type: 'replyMessage', id, reply })
      },

      // Blokir pendukung (PRD F-08) — tersimpan di backend pada mode API.
      toggleBlockSupporter: async (name) => {
        if (live) {
          const blocked = state.blockedSupporters.includes(name)
          if (blocked) await api.unblockSupporter(name)
          else await api.blockSupporter(name)
          await refresh()
          return
        }
        dispatch({ type: 'toggleBlockSupporter', name })
      },

      // Target dukungan (PRD F-13). Mode API memakai PATCH /goals (upsert).
      // Kedua field selalu dikirim: kalau hanya `title` yang berubah saat baris
      // belum ada, target_amount akan tersimpan 0 dan pilihan preset hilang.
      updateGoal: async (payload) => {
        dispatch({ type: 'updateGoal', payload })
        if (live) {
          const next = { ...state.goal, ...payload }
          await api.updateGoal({
            title: next.title || '',
            target_amount: next.target ?? 0,
            description: next.description ?? '',
          })
          await refresh()
        }
      },

      createPayout: async (payload) => {
        if (live) {
          await api.createPayout({
            payout_account_id: payload.accountId,
            amount: payload.amount,
            otp_code: payload.otp ?? '000000',
          })
          await refresh()
          return
        }
        dispatch({ type: 'createPayout', ...payload })
      },

      addPayoutAccount: async (payload) => {
        if (live) {
          await api.addPayoutAccount({
            account_type: payload.type,
            bank_code: payload.bank,
            account_number: payload.number,
            account_name: payload.holder,
          })
          await refresh()
          return
        }
        dispatch({ type: 'addPayoutAccount', payload })
      },

      reset: () => dispatch({ type: 'reset' }),

      // --- derived
      stats: deriveStats(state.donations),
      topSupporters: deriveTopSupporters(state.donations),
      balance:
        live && remoteBalance
          ? remoteBalance
          : deriveBalance(state.donations, state.payouts, state.settings.serviceFeeBorneBy),
    }
  }, [
    state,
    mode,
    loggedIn,
    authError,
    login,
    register,
    googleLogin,
    logout,
    refresh,
    remoteBalance,
  ])

  return <StoreContext.Provider value={apiSurface}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>')
  return ctx
}

/* ------------------------------------------------------------------ */
/* Selectors                                                           */
/* ------------------------------------------------------------------ */

function deriveStats(donations) {
  const verified = donations.filter((d) => d.status === 'verified')
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)

  const today = verified.filter((d) => new Date(d.paidAt ?? d.createdAt) >= startOfToday)
  const total = verified.reduce((s, d) => s + d.amount, 0)

  return {
    total,
    count: verified.length,
    todayTotal: today.reduce((s, d) => s + d.amount, 0),
    todayCount: today.length,
    avg: verified.length ? Math.round(total / verified.length) : 0,
    largest: verified.reduce((m, d) => Math.max(m, d.amount), 0),
    pendingCount: donations.filter((d) => d.status === 'review').length,
    awaitingCount: donations.filter((d) => d.status === 'pending').length,
    rejectedCount: donations.filter((d) => d.status === 'rejected').length,
    uniqueSupporters: new Set(verified.filter((d) => !d.isAnonymous).map((d) => d.name)).size,
  }
}

function deriveTopSupporters(donations) {
  const map = new Map()
  donations
    .filter((d) => d.status === 'verified')
    .forEach((d) => {
      const key = d.isAnonymous ? 'Anonim' : d.name
      const prev = map.get(key) ?? { name: key, total: 0, count: 0, isAnonymous: d.isAnonymous }
      map.set(key, { ...prev, total: prev.total + d.amount, count: prev.count + 1 })
    })
  return [...map.values()].sort((a, b) => b.total - a.total).slice(0, 5)
}

/**
 * Saldo kreator dihitung dari ledger, bukan disimpan sebagai satu angka yang
 * dimutasi (PRD §9.3). Sumbernya: dukungan verified dikurangi biaya layanan,
 * lalu dikurangi pencairan yang sudah selesai.
 */
function deriveBalance(donations, payouts = [], feeBorneBy = 'creator') {
  const verified = donations.filter((d) => d.status === 'verified')
  const gross = verified.reduce((s, d) => s + d.amount, 0)
  // Kalau pendukung yang menanggung biaya layanan, kreator menerima penuh.
  const earned = feeBorneBy === 'supporter'
    ? gross
    : verified.reduce((s, d) => s + netAmount(d.amount, SERVICE_FEE_RATE), 0)

  const paidOut = payouts
    .filter((p) => p.status === 'completed')
    .reduce((s, p) => s + p.amount, 0)
  const inFlight = payouts
    .filter((p) => p.status === 'processing')
    .reduce((s, p) => s + p.amount, 0)

  return {
    gross,
    earned,
    serviceFee: gross - earned,
    paidOut,
    inFlight,
    available: Math.max(earned - paidOut - inFlight, 0),
    totalWithdrawn: paidOut,
  }
}
