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
  mediaUrl: d.media_url,
  mediaType: d.media_type,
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
  overlayAnimation: s.overlay_animation ?? 'slide',
  overlaySound: s.overlay_sound ?? 'bell',
  overlayBackgroundColor: s.overlay_background_color ?? '#14213d',
  overlayBackgroundUrl: s.overlay_background_url ?? '',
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
  pageCoverColor: s.page_cover_color ?? '#2f5bb7',
  pageSupportButtonText: s.page_support_button_text ?? 'Dukung sekarang',
  pageMessage: s.page_message ?? '',
  pageThankyouMessage: s.page_thankyou_message ?? '',
  pageShowGoal: s.page_show_goal ?? true,
  pageShowQuickAmounts: s.page_show_quick_amounts ?? true,
  pageShowTrustBadges: s.page_show_trust_badges ?? true,
  pageCustomEnabled: s.page_custom_enabled ?? false,
  pageCustomButtonText: s.page_custom_button_text ?? 'Traktir Kopi',
  pageCustomItemName: s.page_custom_item_name ?? 'Kopi',
  pageCustomItemImage: s.page_custom_item_image ?? '',
  pageCustomItemPrice: s.page_custom_item_price ?? 10_000,
  pageSupporterGoal: s.page_supporter_goal ?? false,
  pageSupporterGoalTitle: s.page_supporter_goal_title ?? '',
  pageSupporterGoalTarget: s.page_supporter_goal_target ?? 0,
  pageSupporterGoalDesc: s.page_supporter_goal_desc ?? '',
})

/** State UI → payload backend. Hanya field yang dikirim. */
export const toSettingsPayload = (patch) => {
  const map = {
    minAmount: 'min_donation_amount',
    alertDuration: 'alert_duration_seconds',
    overlayTheme: 'overlay_theme',
    overlayAnimation: 'overlay_animation',
    overlaySound: 'overlay_sound',
    overlayBackgroundColor: 'overlay_background_color',
    overlayBackgroundUrl: 'overlay_background_url',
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
    pageCoverColor: 'page_cover_color',
    pageSupportButtonText: 'page_support_button_text',
    pageMessage: 'page_message',
    pageThankyouMessage: 'page_thankyou_message',
    pageShowGoal: 'page_show_goal',
    pageShowQuickAmounts: 'page_show_quick_amounts',
    pageShowTrustBadges: 'page_show_trust_badges',
    pageCustomEnabled: 'page_custom_enabled',
    pageCustomButtonText: 'page_custom_button_text',
    pageCustomItemName: 'page_custom_item_name',
    pageCustomItemImage: 'page_custom_item_image',
    pageCustomItemPrice: 'page_custom_item_price',
    pageSupporterGoal: 'page_supporter_goal',
    pageSupporterGoalTitle: 'page_supporter_goal_title',
    pageSupporterGoalTarget: 'page_supporter_goal_target',
    pageSupporterGoalDesc: 'page_supporter_goal_desc',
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
