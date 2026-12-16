/**
 * Pemetaan bentuk API (snake_case, istilah backend) ke bentuk yang dipakai
 * komponen (camelCase, istilah UI).
 *
 * Dipisah dari StoreContext supaya kalau kontrak backend berubah, hanya file
 * ini yang perlu disentuh — komponen tetap sama.
 */

export const mapDonation = (d) => ({
  id: d.id,
  name: d.is_anonymous ? 'Anonim' : d.supporter_name,
  amount: d.amount,
  netAmount: d.net_amount,
  message: d.message,
  status: d.status,
  isAnonymous: d.is_anonymous,
  messageVisible: d.message_visible !== false,
  reply: d.reply_message ?? null,
  repliedAt: d.replied_at ?? null,
  method: d.payment_method ?? 'QRIS',
  createdAt: d.created_at,
  paidAt: d.paid_at,
  shownAt: null,
})

export const mapPayout = (p) => ({
  id: p.id,
  amount: p.amount,
  fee: p.fee,
  netAmount: p.net_amount,
  account: p.account ?? '—',
  status: p.status,
  createdAt: p.created_at,
  completedAt: p.completed_at,
})

export const mapAccount = (a) => ({
  id: a.id,
  type: a.account_type,
  bank: a.bank_code ?? a.account_type,
  number: a.account_number_masked,
  holder: a.account_name,
  verified: a.is_verified,
  isDefault: a.is_default,
})

/** Settings backend → state UI. Hanya field yang punya padanan. */
export const mapSettings = (s) => ({
  minAmount: s.min_donation_amount,
  alertDuration: s.alert_duration_seconds,
  overlayTheme: s.overlay_theme,
  profanityFilter: s.profanity_filter,
  bannedWords: s.banned_words ?? [],
  serviceFeeBorneBy: s.service_fee_borne_by,
  gatewayFeeBorneBy: s.gateway_fee_borne_by,
  donateButtonText: s.donate_button_text,
  showTotalCollected: s.show_total_collected,
  showTopSupporters: s.show_top_supporters,
  showMessages: s.show_messages,
  soundEnabled: s.alert_sound_enabled,
  ttsEnabled: s.tts_enabled,
  ttsMinAmount: s.tts_min_amount,
  gifEnabled: s.gif_enabled,
  emailNotifications: s.email_notifications,
  // --- tampilan halaman publik ---
  pageCoverUrl: s.page_cover_url ?? '',
  pageCoverPreset: s.page_cover_preset ?? 'jago',
  pageThemeColor: s.page_theme_color ?? 'jago',
  pageTagline: s.page_tagline ?? '',
  pageSupportButtonText: s.page_support_button_text ?? 'Dukung sekarang',
  pageTipButtonText: s.page_tip_button_text ?? 'Traktir kopi',
  pageMessage: s.page_message ?? '',
  pageShowGoal: s.page_show_goal ?? true,
  pageShowQuickAmounts: s.page_show_quick_amounts ?? true,
  pageShowTrustBadges: s.page_show_trust_badges ?? true,
})

/** State UI → payload backend. Hanya field yang dikirim. */
export const toSettingsPayload = (patch) => {
  const map = {
    minAmount: 'min_donation_amount',
    alertDuration: 'alert_duration_seconds',
    overlayTheme: 'overlay_theme',
    profanityFilter: 'profanity_filter',
    bannedWords: 'banned_words',
    serviceFeeBorneBy: 'service_fee_borne_by',
    gatewayFeeBorneBy: 'gateway_fee_borne_by',
    donateButtonText: 'donate_button_text',
    showTotalCollected: 'show_total_collected',
    showTopSupporters: 'show_top_supporters',
    showMessages: 'show_messages',
    soundEnabled: 'alert_sound_enabled',
    ttsEnabled: 'tts_enabled',
    ttsMinAmount: 'tts_min_amount',
    gifEnabled: 'gif_enabled',
    emailNotifications: 'email_notifications',
    // --- tampilan halaman publik ---
    pageCoverUrl: 'page_cover_url',
    pageCoverPreset: 'page_cover_preset',
    pageThemeColor: 'page_theme_color',
    pageTagline: 'page_tagline',
    pageSupportButtonText: 'page_support_button_text',
    pageTipButtonText: 'page_tip_button_text',
    pageMessage: 'page_message',
    pageShowGoal: 'page_show_goal',
    pageShowQuickAmounts: 'page_show_quick_amounts',
    pageShowTrustBadges: 'page_show_trust_badges',
  }
  return Object.fromEntries(
    Object.entries(patch)
      .filter(([k]) => k in map)
      .map(([k, v]) => [map[k], v]),
  )
}

/**
 * Backend belum punya fitur status live, jadi jangan mengarang angka.
 * `isLive: false` membuat indikator LIVE tidak tampil di console maupun
 * halaman publik — lebih baik diam daripada menampilkan "NaN penonton".
 */
export const mapCreator = (me) => ({
  handle: me.handle,
  displayName: me.display_name,
  bio: me.bio,
  avatarUrl: me.avatar_url,
  verified: me.email_verified,
  isLive: false,
  liveViewers: 0,
  followers: 0,
  settings: mapSettings(me.settings),
})

/** Statistik diturunkan dari daftar donasi — sama seperti versi lokal. */
export const mapBalance = (b) => ({
  gross: b.earned,
  earned: b.earned,
  serviceFee: b.service_fee,
  paidOut: b.total_withdrawn,
  inFlight: b.in_flight,
  available: b.available,
  totalWithdrawn: b.total_withdrawn,
})
