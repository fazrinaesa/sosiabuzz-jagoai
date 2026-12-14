// Seed data — purely for frontend prototype.
// In production these come from the API.

const minutesAgo = (m) => new Date(Date.now() - m * 60_000).toISOString()

export const CREATOR = {
  handle: 'diormajorie',
  displayName: 'JagoAI',
  tagline: 'Asisten AI buat kreator Indonesia 🇮🇩',
  bio: 'Live ngoding, bahas AI, dan bikin bot. Dukung lewat sawer biar makin semangat!',
  avatarEmoji: '🤖',
  verified: true,
  isLive: true,
  liveTitle: 'Ngoding bot JagoAI — Part 12',
  liveViewers: 1284,
  followers: 12480,
  supporters: 386,
  balance: 1_842_500,
  pendingPayout: 0,
  goal: { title: 'Upgrade GPU buat training', target: 15_000_000, current: 9_430_000 },
}

export const QUICK_AMOUNTS = [5000, 10000, 25000, 50000, 100000, 250000]

export const PRESET_MESSAGES = [
  'Semangat live-nya! 🔥',
  'Makasih ilmunya, bang!',
  'Traktir kopi buat ngoding ☕',
  'Request bahas RAG dong',
]

export const SEED_DONATIONS = [
  {
    id: 'don_a1',
    name: 'Nisa',
    amount: 10_000,
    message: 'Makasih live-nya!',
    status: 'verified',
    createdAt: minutesAgo(4),
    paidAt: minutesAgo(3),
    shownAt: minutesAgo(2),
    method: 'QRIS',
    isAnonymous: false,
  },
  {
    id: 'don_a2',
    name: 'Bagas',
    amount: 50_000,
    message: 'Request bahas vector database dong bang',
    status: 'pending',
    createdAt: minutesAgo(2),
    paidAt: null,
    shownAt: null,
    method: 'QRIS',
    isAnonymous: false,
  },
  {
    id: 'don_a3',
    name: 'Anonim',
    amount: 25_000,
    message: 'Semangat terus, jangan lupa istirahat',
    status: 'verified',
    createdAt: minutesAgo(18),
    paidAt: minutesAgo(17),
    shownAt: minutesAgo(16),
    method: 'QRIS',
    isAnonymous: true,
  },
  {
    id: 'don_a4',
    name: 'Rafi',
    amount: 5_000,
    message: 'Wkwk bot-nya lucu',
    status: 'rejected',
    createdAt: minutesAgo(35),
    paidAt: null,
    shownAt: null,
    method: 'Transfer Manual',
    isAnonymous: false,
  },
  {
    id: 'don_a5',
    name: 'Dewi',
    amount: 100_000,
    message: 'Buat beli GPU! 🔥🔥',
    status: 'verified',
    createdAt: minutesAgo(52),
    paidAt: minutesAgo(51),
    shownAt: minutesAgo(50),
    method: 'QRIS',
    isAnonymous: false,
  },
  {
    id: 'don_a6',
    name: 'Yoga',
    amount: 15_000,
    message: 'Pertama kali sawer, semoga berkah',
    status: 'verified',
    createdAt: minutesAgo(74),
    paidAt: minutesAgo(73),
    shownAt: minutesAgo(72),
    method: 'QRIS',
    isAnonymous: false,
  },
  {
    id: 'don_a7',
    name: 'Anonim',
    amount: 250_000,
    message: 'Dari silent reader, makasih banyak',
    status: 'verified',
    createdAt: minutesAgo(120),
    paidAt: minutesAgo(119),
    shownAt: minutesAgo(118),
    method: 'QRIS',
    isAnonymous: true,
  },
  {
    id: 'don_a8',
    name: 'Fajar',
    amount: 20_000,
    message: 'Bang, tolong review laptop 5 juta',
    status: 'expired',
    createdAt: minutesAgo(180),
    paidAt: null,
    shownAt: null,
    method: 'QRIS',
    isAnonymous: false,
  },
]

// 14-day revenue series for the dashboard chart
export const REVENUE_SERIES = [
  { day: '27/11', value: 320_000 },
  { day: '28/11', value: 180_000 },
  { day: '29/11', value: 540_000 },
  { day: '30/11', value: 410_000 },
  { day: '01/12', value: 260_000 },
  { day: '02/12', value: 720_000 },
  { day: '03/12', value: 640_000 },
  { day: '04/12', value: 380_000 },
  { day: '05/12', value: 890_000 },
  { day: '06/12', value: 510_000 },
  { day: '07/12', value: 430_000 },
  { day: '08/12', value: 680_000 },
  { day: '09/12', value: 940_000 },
  { day: '10/12', value: 1_120_000 },
]

export const PAYMENT_METHODS = [
  { code: 'QRIS', label: 'QRIS', note: 'Semua e-wallet & m-banking', fee: '0,7%', icon: 'qris' },
  { code: 'OVO', label: 'OVO', note: 'Lewat QRIS', fee: '0,7%', icon: 'ovo' },
  { code: 'SHOPEEPAY', label: 'ShopeePay', note: 'Lewat QRIS', fee: '0,7%', icon: 'shopeepay' },
  { code: 'TRANSFER', label: 'Transfer Manual', note: 'Verifikasi oleh moderator', fee: 'Gratis', icon: 'bank' },
]

// --- Keuangan kreator (F-09) --------------------------------------------
// Biaya layanan platform, dipotong dari nominal dukungan. Lihat PRD §2.5.
export const SERVICE_FEE_RATE = 0.05
export const MIN_PAYOUT = 5_000
export const PAYOUT_FEE = 900

export const PAYOUT_ACCOUNTS = [
  {
    id: 'acc_bca',
    type: 'bank',
    bank: 'BCA',
    number: '8820 4471 9902',
    holder: 'Dimas Pratama',
    verified: true,
    isDefault: true,
  },
  {
    id: 'acc_gopay',
    type: 'ewallet',
    bank: 'GoPay',
    number: '0812 8899 1122',
    holder: 'Dimas Pratama',
    verified: true,
    isDefault: false,
  },
]

export const SEED_PAYOUTS = [
  {
    id: 'po_9f21',
    amount: 150_000,
    fee: 900,
    account: 'BCA · 8820 4471 9902',
    status: 'completed',
    createdAt: minutesAgo(60 * 26),
    completedAt: minutesAgo(60 * 25),
  },
  {
    id: 'po_8c44',
    amount: 100_000,
    fee: 900,
    account: 'BCA · 8820 4471 9902',
    status: 'completed',
    createdAt: minutesAgo(60 * 24 * 9),
    completedAt: minutesAgo(60 * 24 * 8),
  },
]

// Distribusi transaksi per jam (0–23) untuk analitik "jam ramai" (F-10).
export const HOURLY_ACTIVITY = [
  2, 1, 0, 0, 0, 1, 3, 5, 6, 8, 7, 5, 4, 6, 8, 9, 11, 14, 18, 26, 34, 31, 22, 12,
]

export const OVERLAY_THEMES = [
  { id: 'neon', name: 'Neon Blue', accent: '#5b8bd0', bg: 'rgba(19,30,61,0.92)' },
  { id: 'sunset', name: 'Sunset', accent: '#f59e0b', bg: 'rgba(60,24,10,0.92)' },
  { id: 'mint', name: 'Mint', accent: '#10b981', bg: 'rgba(6,40,32,0.92)' },
  { id: 'rose', name: 'Rose', accent: '#f43f5e', bg: 'rgba(56,12,26,0.92)' },
]

// Kata yang disensor di overlay & halaman publik (F-12).
export const DEFAULT_BANNED_WORDS = ['anjing', 'bangsat', 'kontol', 'memek', 'goblok']

