/* eslint-disable react-refresh/only-export-components --
   Standard React Context pattern: the provider and its hook belong together.
   Splitting them would only add indirection. */
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react'
import { CREATOR, SEED_DONATIONS, SEED_PAYOUTS, PAYOUT_ACCOUNTS, DEFAULT_BANNED_WORDS, SERVICE_FEE_RATE } from '../lib/mockData'
import { uid, netAmount } from '../lib/format'

const STORAGE_KEY = 'sosiabuzz-jagoai:v1'
const CHANNEL_NAME = 'sosiabuzz-jagoai'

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
    acceptMessage: true,
    requireName: true,
    serviceFeeBorneBy: 'creator', // creator | supporter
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

    case 'reset':
      return initialState

    default:
      return state
  }
}

/* ------------------------------------------------------------------ */
/* Persistence                                                         */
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
    try {
      const serialized = JSON.stringify(state)
      if (lastWrittenRef.current === serialized) return
      lastWrittenRef.current = serialized
      localStorage.setItem(STORAGE_KEY, serialized)
    } catch {
      /* quota — ignore in prototype */
    }
  }, [state])

  // Cross-tab hydration.
  useEffect(() => {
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
  }, [])

  const api = useMemo(() => {
    const broadcast = (donation) =>
      channelRef.current?.postMessage({ type: 'alert', donation })

    const find = (id) => state.donations.find((d) => d.id === id)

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

      // --- viewer
      createDonation: (payload) => {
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
      claimPaid: (id) => dispatch({ type: 'claimPaid', id }),

      // --- moderator
      verify: (id) => {
        dispatch({ type: 'verify', id })
        const d = find(id)
        if (d) broadcast({ ...d, status: 'verified' })
      },
      reject: (id) => dispatch({ type: 'reject', id }),
      expire: (id) => dispatch({ type: 'expire', id }),
      replay: (id) => {
        const d = find(id)
        if (d) broadcast(d)
      },
      updateSettings: (payload) => dispatch({ type: 'updateSettings', payload }),
      toggleMessage: (id) => dispatch({ type: 'toggleMessage', id }),
      replyMessage: (id, reply) => dispatch({ type: 'replyMessage', id, reply }),
      toggleBlockSupporter: (name) => dispatch({ type: 'toggleBlockSupporter', name }),
      updateGoal: (payload) => dispatch({ type: 'updateGoal', payload }),
      createPayout: (payload) => dispatch({ type: 'createPayout', ...payload }),
      reset: () => dispatch({ type: 'reset' }),

      // --- derived
      stats: deriveStats(state.donations),
      topSupporters: deriveTopSupporters(state.donations),
      balance: deriveBalance(state.donations, state.payouts, state.settings.serviceFeeBorneBy),
    }
  }, [state])

  return <StoreContext.Provider value={api}>{children}</StoreContext.Provider>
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
