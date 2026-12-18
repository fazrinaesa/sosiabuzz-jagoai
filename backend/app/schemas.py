"""Skema request/response. Format response mengikuti PRD §10.4."""
from datetime import datetime

from pydantic import AliasChoices, BaseModel, EmailStr, Field


# ---------------------------------------------------------------- envelope
class Meta(BaseModel):
    page: int = 1
    per_page: int = 20
    total: int = 0


class ErrorBody(BaseModel):
    code: str
    message: str
    details: list = []


class ErrorResponse(BaseModel):
    error: ErrorBody


# -------------------------------------------------------------------- auth
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    display_name: str = Field(min_length=2, max_length=100)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


class CreatorPublic(BaseModel):
    id: str
    handle: str
    display_name: str
    onboarded: bool = False


class LoginResponse(TokenPair):
    creator: CreatorPublic


class RegisterResponse(BaseModel):
    id: str
    email: str
    handle: str
    email_verified: bool = False
    message: str


# ---------------------------------------------------------------- settings
class SettingsOut(BaseModel):
    min_donation_amount: int
    donate_button_text: str
    show_total_collected: bool
    show_top_supporters: bool
    show_messages: bool
    service_fee_borne_by: str
    gateway_fee_borne_by: str
    alert_duration_seconds: int
    overlay_theme: str
    overlay_animation: str = "slide"
    overlay_sound: str = "bell"
    overlay_background_color: str = "#14213d"
    overlay_background_url: str | None = None
    profanity_filter: bool
    banned_words: list[str] = []
    alert_sound_enabled: bool = True
    tts_enabled: bool = False
    tts_min_amount: int = 0
    gif_enabled: bool = True
    email_notifications: bool = True
    # --- tampilan halaman publik ---
    page_cover_url: str | None = None
    page_cover_color: str = "#2f5bb7"
    page_support_button_text: str = "Dukung sekarang"
    page_message: str | None = None
    page_thankyou_message: str | None = None
    page_show_goal: bool = True
    page_show_quick_amounts: bool = True
    page_show_trust_badges: bool = True
    page_custom_enabled: bool = False
    page_custom_button_text: str = "Traktir Kopi"
    page_custom_item_name: str = "Kopi"
    page_custom_item_image: str | None = None
    page_custom_item_price: int = 10_000
    page_supporter_goal: bool = False
    page_supporter_goal_title: str | None = None
    page_supporter_goal_target: int = 0
    page_supporter_goal_desc: str | None = None


class SettingsUpdate(BaseModel):
    min_donation_amount: int | None = Field(default=None, ge=1000, le=10_000_000)
    donate_button_text: str | None = Field(default=None, max_length=50)
    show_total_collected: bool | None = None
    show_top_supporters: bool | None = None
    show_messages: bool | None = None
    service_fee_borne_by: str | None = None
    gateway_fee_borne_by: str | None = None
    alert_duration_seconds: int | None = Field(default=None, ge=3, le=30)
    overlay_theme: str | None = None
    overlay_animation: str | None = None
    overlay_sound: str | None = None
    overlay_background_color: str | None = None
    overlay_background_url: str | None = None
    profanity_filter: bool | None = None
    banned_words: list[str] | None = None
    alert_sound_enabled: bool | None = None
    tts_enabled: bool | None = None
    tts_min_amount: int | None = Field(default=None, ge=0)
    gif_enabled: bool | None = None
    email_notifications: bool | None = None
    # --- tampilan halaman publik ---
    page_cover_url: str | None = None
    page_cover_color: str | None = None
    page_support_button_text: str | None = Field(default=None, max_length=50)
    page_message: str | None = None
    page_thankyou_message: str | None = None
    page_show_goal: bool | None = None
    page_show_quick_amounts: bool | None = None
    page_show_trust_badges: bool | None = None
    page_custom_enabled: bool | None = None
    page_custom_button_text: str | None = Field(default=None, max_length=50)
    page_custom_item_name: str | None = Field(default=None, max_length=50)
    page_custom_item_image: str | None = None
    page_custom_item_price: int | None = Field(default=None, ge=0, le=10_000_000)
    page_supporter_goal: bool | None = None
    page_supporter_goal_title: str | None = Field(default=None, max_length=150)
    page_supporter_goal_target: int | None = Field(default=None, ge=0, le=1_000_000_000)
    page_supporter_goal_desc: str | None = None


class CreatorMe(BaseModel):
    id: str
    handle: str
    display_name: str
    bio: str | None = None
    avatar_url: str | None = None
    email_verified: bool
    onboarded: bool
    settings: SettingsOut


# --------------------------------------------------------------- donations
class DonationCreate(BaseModel):
    handle: str
    amount: int = Field(ge=1000, le=10_000_000)
    supporter_name: str = Field(min_length=1, max_length=100)
    supporter_email: EmailStr | None = None
    message: str | None = Field(default=None, max_length=500)
    is_anonymous: bool = False
    hide_email: bool = False
    media_url: str | None = Field(default=None, max_length=2048)
    media_type: str | None = None


class FeeOut(BaseModel):
    service_fee: int
    gateway_fee: int
    service_fee_borne_by: str


class DonationCreated(BaseModel):
    donation_id: str
    app_order_id: str
    amount: int
    total_paid: int
    fee_breakdown: FeeOut
    checkout_url: str
    pay_id: str
    expires_at: datetime
    status: str


class DonationStatus(BaseModel):
    donation_id: str
    status: str
    expires_at: datetime
    seconds_remaining: int


class DonationOut(BaseModel):
    id: str
    amount: int
    net_amount: int
    supporter_name: str
    message: str | None = None
    media_url: str | None = None
    media_type: str | None = None
    status: str
    is_anonymous: bool
    message_visible: bool
    reply_message: str | None = None
    replied_at: datetime | None = None
    payment_method: str | None = None
    paid_at: datetime | None = None
    created_at: datetime


# ---------------------------------------------------------------- public
class GoalOut(BaseModel):
    title: str
    description: str | None = None
    target_amount: int
    current_amount: int
    percentage: float


class SupporterBrief(BaseModel):
    name: str
    total: int
    is_anonymous: bool = False


class MessageBrief(BaseModel):
    name: str
    amount: int
    message: str | None = None
    created_at: datetime


class PublicCreator(BaseModel):
    handle: str
    display_name: str
    bio: str | None = None
    avatar_url: str | None = None
    donate_button_text: str
    min_donation_amount: int
    total_collected: int | None = None
    supporter_count: int | None = None
    goal: GoalOut | None = None
    top_supporters: list[SupporterBrief] = []
    recent_messages: list[MessageBrief] = []
    # --- tampilan halaman publik ---
    cover_url: str | None = None
    cover_color: str = "#2f5bb7"
    support_button_text: str = "Dukung sekarang"
    page_message: str | None = None
    thankyou_message: str | None = None
    show_goal: bool = True
    show_quick_amounts: bool = True
    show_trust_badges: bool = True
    custom_enabled: bool = False
    custom_button_text: str = "Traktir Kopi"
    custom_item_name: str = "Kopi"
    custom_item_image: str | None = None
    custom_item_price: int = 10_000
    supporter_goal: bool = False
    supporter_goal_title: str | None = None
    supporter_goal_target: int = 0
    supporter_goal_desc: str | None = None


# ---------------------------------------------------------------- balance
class BalanceOut(BaseModel):
    available: int
    in_flight: int
    earned: int
    service_fee: int
    total_withdrawn: int
    currency: str = "IDR"


class PayoutAccountOut(BaseModel):
    id: str
    account_type: str
    bank_code: str | None = None
    account_number_masked: str
    account_name: str
    is_verified: bool
    is_default: bool


class PayoutAccountCreate(BaseModel):
    account_type: str = "bank"
    bank_code: str | None = None
    account_number: str = Field(min_length=5, max_length=50)
    account_name: str = Field(min_length=2, max_length=100)


class PayoutCreate(BaseModel):
    payout_account_id: str
    amount: int
    otp_code: str = Field(min_length=6, max_length=6)


class PayoutOut(BaseModel):
    id: str
    amount: int
    fee: int
    net_amount: int
    status: str
    completed_at: datetime | None = None
    created_at: datetime


# ---------------------------------------------------------------- webhook
class WebhookData(BaseModel):
    pay_id: str | None = Field(default=None, validation_alias=AliasChoices("payId", "pay_id"))
    app_order_id: str | None = Field(default=None, validation_alias=AliasChoices("appOrderId", "app_order_id"))
    amount: int
    paid_at: datetime | None = Field(default=None, validation_alias=AliasChoices("paidAt", "paid_at"))
    payment_method: str | None = Field(default=None, validation_alias=AliasChoices("paymentMethod", "payment_method"))
    metadata: dict = Field(default_factory=dict)


class WebhookPayload(BaseModel):
    event_id: str = Field(validation_alias=AliasChoices("eventId", "event_id"))
    event_type: str = Field(validation_alias=AliasChoices("event", "event_type"))
    data: WebhookData


# ------------------------------------------------------------------ misc
class MessageToggle(BaseModel):
    message_visible: bool


class ReplyRequest(BaseModel):
    reply: str = Field(min_length=1, max_length=1000)


class ReviewRequest(BaseModel):
    decision: str
    note: str | None = None


class GoalCreate(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    description: str | None = None
    target_amount: int = Field(default=0, ge=0, le=1_000_000_000)


class GoalUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=150)
    description: str | None = None
    target_amount: int | None = Field(default=None, ge=0, le=1_000_000_000)
    is_active: bool | None = None


class AnalyticsDaily(BaseModel):
    date: str
    earnings: int
    transactions: int


class AnalyticsSummary(BaseModel):
    total_earnings: int
    total_transactions: int
    unique_supporters: int
    average_transaction: int
    daily: list[AnalyticsDaily] = []
    by_hour: list[dict] = []
    by_payment_method: list[dict] = []
