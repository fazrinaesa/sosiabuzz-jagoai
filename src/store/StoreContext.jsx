import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react'
import { CREATOR, SEED_DONATIONS } from '../lib/mockData'
import { uid } from '../lib/format'

const STORAGE_KEY = 'sosiabuzz-jagoai:v1'
const CHANNEL_NAME = 'sosiabuzz-jagoai'

/* ------------------------------------------------------------------ */
/* Reducer                                                             */
/* ------------------------------------------------------------------ */

const initialState = {
  creator: CREATOR,
  donations: SEED_DONATIONS,
  queue: [], // donation ids waiting to be shown on the overlay
  activeAlert: null, // { donation, startedAt }
  settings: {
    minAmount: 5000,
    quickAmounts: [5000, 10000, 25000, 50000, 100000, 250000],
    alertDuration: 8,
    autoApprove: false, // if true, "review" goes straight to verified
    soundEnabled: true,
    profanityFilter: true,
    overlayTheme: 'neon',
    acceptMessage: true,
    requireName: true,
  },
}

function reducer(state, action) {
  switch (action.type) {
    case 'hydrate':
      return { ...state, ...action.payload }

    case 'createDonation': {
      // action.payload carries the id minted by the API layer — do not re-mint,
      // otherwise the caller's reference points at a donation that doesn't exist.
      const donation = {
        status: 'pending',
        createdAt: new Date().toISOString(),
        paidAt: null,
        shownAt: null,
        method: 'QRIS',
        isAnonymous: false,
        ...action.payload,
      }
      return { ...state, donations: [donation, ...state.donations] }
    }

    case 'claimPaid': {
      const donations = state.donations.map((d) =>
        d.id === action.id
          ? {
              ...d,
              status: state.settings.autoApprove ? 'verified' : 'review',
              paidAt: new Date().toISOString(),
            }
          : d,
      )
      const target = donations.find((d) => d.id === action.id)
      const shouldQueue = state.settings.autoApprove && target
      return {
        ...state,
        donations,
        queue: shouldQueue ? [...state.queue, action.id] : state.queue,
      }
    }

    case 'verify': {
      const donations = state.donations.map((d) =>
        d.id === action.id
          ? { ...d, status: 'verified', paidAt: d.paidAt ?? new Date().toISOString() }
          : d,
      )
      return { ...state, donations, queue: [...state.queue, action.id] }
    }

    case 'reject':
      return {
        ...state,
        donations: state.donations.map((d) =>
          d.id === action.id ? { ...d, status: 'rejected' } : d,
        ),
        queue: state.queue.filter((id) => id !== action.id),
      }

    case 'expire':
      return {
        ...state,
        donations: state.donations.map((d) =>
          d.id === action.id ? { ...d, status: 'expired' } : d,
        ),
      }

    case 'dequeue':
      return {
        ...state,
        queue: state.queue.filter((id) => id !== action.id),
        activeAlert: { donationId: action.id, startedAt: Date.now() },
      }

    case 'clearAlert':
      return { ...state, activeAlert: null }

    case 'markShown':
      return {
        ...state,
        donations: state.donations.map((d) =>
          d.id === action.id ? { ...d, shownAt: new Date().toISOString() } : d,
        ),
      }

    case 'replay':
      return { ...state, queue: [...state.queue, action.id] }

    case 'updateSettings':
      return { ...state, settings: { ...state.settings, ...action.payload } }

    case 'reset':
      return { ...initialState }

    default:
      return state
  }
}

/* ------------------------------------------------------------------ */
/* Persistence                                                         */
/* ------------------------------------------------------------------ */

const loadState = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return initialState
    const parsed = JSON.parse(raw)
    return {
      ...initialState,
      ...parsed,
      settings: { ...initialState.settings, ...(parsed.settings || {}) },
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

  // BroadcastChannel: lets the OBS overlay (separate tab/window) react
  // instantly when the moderator verifies a donation.
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const ch = new BroadcastChannel(CHANNEL_NAME)
    channelRef.current = ch
    ch.onmessage = (e) => {
      const msg = e.data
      if (msg?.type === 'alert') {
        dispatch({ type: 'dequeue', id: msg.donation.id })
      }
    }
    return () => ch.close()
  }, [])

  // Persist. Guarded against the cross-tab ping-pong: if the serialized value
  // is the one we just received from another tab, do not write it back.
  useEffect(() => {
    try {
      const { activeAlert, ...persistable } = state
      const serialized = JSON.stringify(persistable)
      if (lastWrittenRef.current === serialized) return
      lastWrittenRef.current = serialized
      localStorage.setItem(STORAGE_KEY, serialized)
    } catch {
      /* quota — ignore in prototype */
    }
  }, [state])

  // Cross-tab hydration: when another tab writes, mirror it here.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return
      try {
        const parsed = JSON.parse(e.newValue)
        // Mark as already-persisted so the write-back effect stays silent.
        lastWrittenRef.current = e.newValue
        dispatch({ type: 'hydrate', payload: parsed })
      } catch {
        /* ignore */
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const api = useMemo(() => {
    const broadcast = (donation) => {
      channelRef.current?.postMessage({ type: 'alert', donation })
    }

    return {
      state,
      dispatch,
      creator: state.creator,
      donations: state.donations,
      settings: state.settings,

      // --- viewer actions
      createDonation: (payload) => {
        const donation = {
          id: uid('don'),
          status: 'pending',
          createdAt: new Date().toISOString(),
          paidAt: null,
          shownAt: null,
          method: 'QRIS',
          ...payload,
        }
        // Dispatch the fully-formed object so the store keeps the same id.
        dispatch({ type: 'createDonation', payload: donation })
        return donation
      },
      claimPaid: (id) => dispatch({ type: 'claimPaid', id }),

      // --- moderator actions
      verify: (id) => {
        dispatch({ type: 'verify', id })
        const d = state.donations.find((x) => x.id === id)
        if (d) broadcast({ ...d, status: 'verified' })
      },
      reject: (id) => dispatch({ type: 'reject', id }),
      expire: (id) => dispatch({ type: 'expire', id }),
      replay: (id) => {
        dispatch({ type: 'replay', id })
        const d = state.donations.find((x) => x.id === id)
        if (d) broadcast(d)
      },
      dequeue: (id) => dispatch({ type: 'dequeue', id }),
      clearAlert: () => dispatch({ type: 'clearAlert' }),
      markShown: (id) => dispatch({ type: 'markShown', id }),
      updateSettings: (payload) => dispatch({ type: 'updateSettings', payload }),
      reset: () => dispatch({ type: 'reset' }),

      // --- derived
      stats: deriveStats(state.donations),
      topSupporters: deriveTopSupporters(state.donations),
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
  const avg = verified.length ? Math.round(total / verified.length) : 0
  const largest = verified.reduce((m, d) => Math.max(m, d.amount), 0)

  return {
    total,
    count: verified.length,
    todayTotal: today.reduce((s, d) => s + d.amount, 0),
    todayCount: today.length,
    avg,
    largest,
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
      const prev = map.get(key) || { name: key, total: 0, count: 0, isAnonymous: d.isAnonymous }
      map.set(key, { ...prev, total: prev.total + d.amount, count: prev.count + 1 })
    })
  return [...map.values()].sort((a, b) => b.total - a.total).slice(0, 5)
}
