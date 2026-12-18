"""Model SQLAlchemy — mencerminkan PRD §9.4.

Konvensi: UUID string (kompatibel SQLite & Postgres), nominal integer rupiah,
soft delete hanya pada entitas milik kreator, tabel append-only tanpa deleted_at.
"""
from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


def _uuid() -> str:
    return str(uuid4())


def _now() -> datetime:
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    pass


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_now, onupdate=_now
    )


class Creator(Base, TimestampMixin):
    __tablename__ = "creators"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    handle: Mapped[str] = mapped_column(String(30), unique=True, index=True)
    display_name: Mapped[str] = mapped_column(String(100))
    bio: Mapped[str | None] = mapped_column(Text, nullable=True)
    avatar_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    email_verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="active")
    failed_login_count: Mapped[int] = mapped_column(Integer, default=0)
    locked_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # ID akun Google (sub claim). Null = belum pernah login via Google.
    google_sub: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)
    google_picture: Mapped[str | None] = mapped_column(Text, nullable=True)
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class CreatorSettings(Base, TimestampMixin):
    __tablename__ = "creator_settings"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    creator_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("creators.id", ondelete="CASCADE"), unique=True
    )
    min_donation_amount: Mapped[int] = mapped_column(Integer, default=10_000)
    donate_button_text: Mapped[str] = mapped_column(String(50), default="Beri Dukungan")
    show_total_collected: Mapped[bool] = mapped_column(Boolean, default=True)
    show_supporter_count: Mapped[bool] = mapped_column(Boolean, default=True)
    show_top_supporters: Mapped[bool] = mapped_column(Boolean, default=True)
    show_messages: Mapped[bool] = mapped_column(Boolean, default=True)
    service_fee_borne_by: Mapped[str] = mapped_column(String(10), default="creator")
    gateway_fee_borne_by: Mapped[str] = mapped_column(String(10), default="supporter")
    email_notifications: Mapped[bool] = mapped_column(Boolean, default=True)
    alert_duration_seconds: Mapped[int] = mapped_column(Integer, default=8)
    alert_sound_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    tts_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    tts_min_amount: Mapped[int] = mapped_column(Integer, default=0)
    gif_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    overlay_theme: Mapped[str] = mapped_column(String(30), default="neon")
    overlay_animation: Mapped[str] = mapped_column(String(20), default="slide")
    overlay_sound: Mapped[str] = mapped_column(String(20), default="bell")
    overlay_background_color: Mapped[str] = mapped_column(String(20), default="#14213d")
    overlay_background_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    profanity_filter: Mapped[bool] = mapped_column(Boolean, default=True)
    banned_words: Mapped[str | None] = mapped_column(Text, nullable=True)  # dipisah koma

    # --- Tampilan halaman publik (dilihat pemberi donasi) ---
    # Dikelola di /kreator/tampilan, ala Page Settings SociaBuzz.
    # Catatan: visibilitas total/pendukung/pesan sudah memakai field
    # show_total_collected / show_supporter_count / show_top_supporters /
    # show_messages di atas — jangan diduplikasi di sini.
    page_cover_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    page_cover_color: Mapped[str] = mapped_column(String(20), default="#2f5bb7")
    page_support_button_text: Mapped[str] = mapped_column(String(50), default="Dukung sekarang")
    page_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    page_thankyou_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    page_show_goal: Mapped[bool] = mapped_column(Boolean, default=True)
    page_show_quick_amounts: Mapped[bool] = mapped_column(Boolean, default=True)
    page_show_trust_badges: Mapped[bool] = mapped_column(Boolean, default=True)

    # Tombol custom ("Traktir Kopi") — donasi kelipatan harga per unit.
    page_custom_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    page_custom_button_text: Mapped[str] = mapped_column(String(50), default="Traktir Kopi")
    page_custom_item_name: Mapped[str] = mapped_column(String(50), default="Kopi")
    page_custom_item_image: Mapped[str | None] = mapped_column(Text, nullable=True)
    page_custom_item_price: Mapped[int] = mapped_column(Integer, default=10_000)

    # Blok "Jumlah Pendukung": target jumlah pendukung + deskripsi.
    page_supporter_goal: Mapped[bool] = mapped_column(Boolean, default=False)
    page_supporter_goal_title: Mapped[str | None] = mapped_column(String(150), nullable=True)
    page_supporter_goal_target: Mapped[int] = mapped_column(Integer, default=0)
    page_supporter_goal_desc: Mapped[str | None] = mapped_column(Text, nullable=True)

    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class RefreshToken(Base):
    __tablename__ = "refresh_tokens"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    creator_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("creators.id", ondelete="CASCADE"), index=True
    )
    session_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    token_hash: Mapped[str] = mapped_column(String(255), unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class LoginSession(Base):
    __tablename__ = "login_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    creator_id: Mapped[str] = mapped_column(String(36), ForeignKey("creators.id", ondelete="CASCADE"), index=True)
    method: Mapped[str] = mapped_column(String(20))
    ip_address: Mapped[str | None] = mapped_column(String(45), nullable=True)
    user_agent: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    last_used_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class Donation(Base, TimestampMixin):
    __tablename__ = "donations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    creator_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("creators.id", ondelete="RESTRICT"), index=True
    )
    app_order_id: Mapped[str] = mapped_column(String(64), unique=True)
    amount: Mapped[int] = mapped_column(Integer)
    service_fee: Mapped[int] = mapped_column(Integer, default=0)
    gateway_fee: Mapped[int] = mapped_column(Integer, default=0)
    total_paid: Mapped[int] = mapped_column(Integer)
    net_amount: Mapped[int] = mapped_column(Integer)
    currency: Mapped[str] = mapped_column(String(3), default="IDR")
    supporter_name: Mapped[str] = mapped_column(String(100))
    supporter_email: Mapped[str | None] = mapped_column(Text, nullable=True)
    message: Mapped[str | None] = mapped_column(Text, nullable=True)
    media_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    media_type: Mapped[str | None] = mapped_column(String(50), nullable=True)
    is_anonymous: Mapped[bool] = mapped_column(Boolean, default=False)
    hide_email: Mapped[bool] = mapped_column(Boolean, default=False)
    status: Mapped[str] = mapped_column(String(20), default="pending", index=True)
    payment_method: Mapped[str | None] = mapped_column(String(30), nullable=True)
    payment_reference: Mapped[str | None] = mapped_column(String(100), nullable=True)
    last_payment_check_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    review_reason: Mapped[str | None] = mapped_column(String(100), nullable=True)
    message_visible: Mapped[bool] = mapped_column(Boolean, default=True)
    reply_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    replied_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    paid_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class PaymentEvent(Base):
    """Idempotensi webhook: satu event_id hanya diproses sekali."""

    __tablename__ = "payment_events"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    event_id: Mapped[str] = mapped_column(String(100), unique=True)
    event_type: Mapped[str] = mapped_column(String(50))
    donation_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("donations.id", ondelete="SET NULL"), nullable=True
    )
    signature_ok: Mapped[bool] = mapped_column(Boolean, default=False)
    processed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class LedgerEntry(Base):
    """Sumber kebenaran saldo. Append-only — tidak pernah di-update/dihapus."""

    __tablename__ = "ledger_entries"
    __table_args__ = (UniqueConstraint("donation_id", "entry_type", name="uq_ledger_donation_type"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    creator_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("creators.id", ondelete="RESTRICT"), index=True
    )
    donation_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    payout_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    entry_type: Mapped[str] = mapped_column(String(30))
    amount: Mapped[int] = mapped_column(Integer)
    balance_after: Mapped[int] = mapped_column(Integer, default=0)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class PayoutAccount(Base, TimestampMixin):
    __tablename__ = "payout_accounts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    creator_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("creators.id", ondelete="CASCADE"), index=True
    )
    account_type: Mapped[str] = mapped_column(String(20), default="bank")
    bank_code: Mapped[str | None] = mapped_column(String(20), nullable=True)
    account_number: Mapped[str] = mapped_column(String(50))
    account_name: Mapped[str] = mapped_column(String(100))
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    is_default: Mapped[bool] = mapped_column(Boolean, default=False)
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class Payout(Base, TimestampMixin):
    __tablename__ = "payouts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    creator_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("creators.id", ondelete="RESTRICT"), index=True
    )
    payout_account_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("payout_accounts.id", ondelete="RESTRICT")
    )
    amount: Mapped[int] = mapped_column(Integer)
    fee: Mapped[int] = mapped_column(Integer, default=900)
    net_amount: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(20), default="processing")
    failure_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    otp_verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class Goal(Base, TimestampMixin):
    __tablename__ = "goals"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    creator_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("creators.id", ondelete="CASCADE"), index=True
    )
    title: Mapped[str] = mapped_column(String(150))
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    target_amount: Mapped[int] = mapped_column(Integer, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class OverlayToken(Base):
    __tablename__ = "overlay_tokens"
    __table_args__ = (UniqueConstraint("token", name="uq_overlay_tokens_token"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    creator_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("creators.id", ondelete="CASCADE"), index=True
    )
    token: Mapped[str] = mapped_column(String(64), index=True)
    kind: Mapped[str] = mapped_column(String(30), default="alert")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class BlockedSupporter(Base, TimestampMixin):
    """Pendukung yang diblokir kreator (PRD F-08).

    Kunci blokir adalah nama tampilan karena itu satu-satunya identitas yang
    konsisten antar donasi; email bersifat opsional dan sering tidak diisi.
    """

    __tablename__ = "blocked_supporters"
    __table_args__ = (
        UniqueConstraint("creator_id", "name", name="uq_blocked_supporters_creator_name"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    creator_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("creators.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(String(100))
