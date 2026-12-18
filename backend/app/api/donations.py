"""Dukungan: pembuatan tagihan, riwayat, dan aksi pesan (PRD F-04, F-07)."""
from datetime import datetime, timedelta, timezone
from uuid import uuid4
from urllib.parse import urlparse
import httpx

from fastapi import APIRouter, Header, Query, status
from sqlalchemy import func, select

from ..deps import CurrentCreator, SessionDep
from ..errors import ConflictError, NotFoundError, ValidationError
from ..models import Creator, CreatorSettings, Donation
from ..schemas import (
    DonationCreate,
    DonationCreated,
    DonationOut,
    DonationStatus,
    FeeOut,
    MessageToggle,
    ReplyRequest,
    ReviewRequest,
)
from ..services.fees import compute_fees
from ..services.payment import get_payment_provider
from ..services.donation_settlement import settle_paid

router = APIRouter(tags=["donations"])

CHARGE_TTL_SECONDS = 900


@router.post("/donations", response_model=dict, status_code=status.HTTP_201_CREATED)
async def create_donation(
    payload: DonationCreate,
    session: SessionDep,
    idempotency_key: str | None = Header(default=None, alias="X-Idempotency-Key"),
):
    creator = await session.scalar(
        select(Creator).where(Creator.handle == payload.handle, Creator.deleted_at.is_(None))
    )
    if creator is None:
        raise NotFoundError("Kreator tidak ditemukan", code="CREATOR_NOT_FOUND")

    settings = await session.scalar(
        select(CreatorSettings).where(CreatorSettings.creator_id == creator.id)
    )
    min_amount = settings.min_donation_amount if settings else 10_000
    if payload.amount < min_amount:
        raise ValidationError(
            f"Nominal minimal Rp{min_amount:,}".replace(",", "."), code="AMOUNT_BELOW_MINIMUM"
        )
    if payload.media_url:
        media_url = urlparse(payload.media_url)
        local_dev = settings.env != "production" and media_url.scheme == "http" and media_url.hostname in ("localhost", "127.0.0.1")
        if (media_url.scheme != "https" and not local_dev) or payload.media_type not in ("image/jpeg", "image/png", "image/gif", "video/mp4", "video/webm"):
            raise ValidationError("Media donasi tidak valid", code="INVALID_MEDIA")

    # appOrderId = kunci idempoten. Pakai header bila ada agar klik ganda
    # mengembalikan tagihan yang sama, bukan membuat dua tagihan (PRD §9.2).
    app_order_id = idempotency_key or f"jb_{uuid4().hex[:16]}"
    existing = await session.scalar(
        select(Donation).where(Donation.app_order_id == app_order_id)
    )
    if existing:
        raise ConflictError("Permintaan duplikat", code="DUPLICATE_REQUEST")

    fees = compute_fees(
        payload.amount,
        service_borne_by=settings.service_fee_borne_by if settings else "creator",
        gateway_borne_by=settings.gateway_fee_borne_by if settings else "supporter",
    )

    provider = get_payment_provider()
    charge = await provider.create_charge(
        app_order_id=app_order_id,
        amount=fees.total_paid,
        description=f"Dukungan untuk {creator.display_name}",
        customer_name=payload.supporter_name,
        metadata={
            "message": payload.message or "",
            "is_anonymous": payload.is_anonymous,
            "creator_handle": creator.handle,
        },
        expires_in_seconds=CHARGE_TTL_SECONDS,
    )

    donation = Donation(
        creator_id=creator.id,
        app_order_id=app_order_id,
        amount=payload.amount,
        service_fee=fees.service_fee,
        gateway_fee=fees.gateway_fee,
        total_paid=fees.total_paid,
        net_amount=fees.net_amount,
        supporter_name="Anonim" if payload.is_anonymous else payload.supporter_name,
        supporter_email=None if payload.hide_email else payload.supporter_email,
        message=payload.message,
        media_url=payload.media_url,
        media_type=payload.media_type,
        is_anonymous=payload.is_anonymous,
        hide_email=payload.hide_email,
        status="pending",
        payment_method="QRIS",
        payment_reference=charge.pay_id,
        expires_at=charge.expires_at,
    )
    session.add(donation)
    await session.commit()

    return {
        "data": DonationCreated(
            donation_id=donation.id,
            app_order_id=app_order_id,
            amount=donation.amount,
            total_paid=donation.total_paid,
            fee_breakdown=FeeOut(
                service_fee=donation.service_fee,
                gateway_fee=donation.gateway_fee,
                service_fee_borne_by=settings.service_fee_borne_by if settings else "creator",
            ),
            checkout_url=charge.checkout_url,
            pay_id=charge.pay_id,
            expires_at=donation.expires_at,
            status=donation.status,
        ).model_dump()
    }


@router.get("/donations/{donation_id}/status", response_model=dict)
async def donation_status(donation_id: str, session: SessionDep):
    donation = await session.get(Donation, donation_id)
    if donation is None:
        raise NotFoundError("Transaksi tidak ditemukan", code="DONATION_NOT_FOUND")

    # Cadangan saat URL webhook aplikasi JagoAI Pay belum dikonfigurasi.
    # Hanya status PAID yang mengubah donasi; gateway pernah mengembalikan
    # FAILED terlalu dini saat QR pembayaran masih berlaku.
    checked = donation.last_payment_check_at
    if checked and checked.tzinfo is None:
        checked = checked.replace(tzinfo=timezone.utc)
    now = datetime.now(timezone.utc)
    if settings.pay_api_key and donation.status != "verified" and donation.payment_reference and (not checked or (now - checked).total_seconds() >= 10):
        donation.last_payment_check_at = now
        await session.commit()
        try:
            charge = await get_payment_provider().get_charge(donation.payment_reference)
            charge = charge.get("data") or charge
            if isinstance(charge, dict) and str(charge.get("status", "")).upper() == "PAID" and charge.get("amount") is not None and charge.get("payId", donation.payment_reference) == donation.payment_reference and charge.get("appOrderId", donation.app_order_id) == donation.app_order_id:
                paid_at = datetime.fromisoformat(charge["paidAt"].replace("Z", "+00:00")) if charge.get("paidAt") else None
                method = charge.get("paymentMethod")
                await settle_paid(session, donation, amount=int(charge.get("amount", 0)), paid_at=paid_at, payment_method=method if isinstance(method, str) else None)
        except (httpx.HTTPError, ValueError, TypeError):
            pass

    expires = donation.expires_at
    if expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    remaining = max(int((expires - now).total_seconds()), 0)

    return {
        "data": DonationStatus(
            donation_id=donation.id,
            status=donation.status,
            expires_at=donation.expires_at,
            seconds_remaining=remaining,
        ).model_dump()
    }


@router.get("/donations", response_model=dict)
async def list_donations(
    creator: CurrentCreator,
    session: SessionDep,
    status_filter: str | None = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=20, ge=1, le=100),
):
    stmt = select(Donation).where(
        Donation.creator_id == creator.id, Donation.deleted_at.is_(None)
    )
    if status_filter:
        stmt = stmt.where(Donation.status == status_filter)

    total = await session.scalar(
        select(func.count()).select_from(stmt.subquery())
    )
    rows = (
        await session.scalars(
            stmt.order_by(Donation.created_at.desc())
            .offset((page - 1) * per_page)
            .limit(per_page)
        )
    ).all()

    return {
        "data": [
            DonationOut(
                id=d.id,
                amount=d.amount,
                net_amount=d.net_amount,
                supporter_name=d.supporter_name,
                message=d.message,
                media_url=d.media_url,
                media_type=d.media_type,
                status=d.status,
                is_anonymous=d.is_anonymous,
                message_visible=d.message_visible,
                reply_message=d.reply_message,
                replied_at=d.replied_at,
                payment_method=d.payment_method,
                paid_at=d.paid_at,
                created_at=d.created_at,
            ).model_dump()
            for d in rows
        ],
        "meta": {"page": page, "per_page": per_page, "total": total or 0},
    }


async def _owned(session, donation_id: str, creator_id: str) -> Donation:
    donation = await session.get(Donation, donation_id)
    if donation is None or donation.creator_id != creator_id:
        raise NotFoundError("Transaksi tidak ditemukan", code="DONATION_NOT_FOUND")
    return donation


@router.patch("/donations/{donation_id}/message", response_model=dict)
async def toggle_message(
    donation_id: str, payload: MessageToggle, creator: CurrentCreator, session: SessionDep
):
    donation = await _owned(session, donation_id, creator.id)
    donation.message_visible = payload.message_visible
    await session.commit()
    return {"data": {"id": donation.id, "message_visible": donation.message_visible}}


@router.post("/donations/{donation_id}/reply", response_model=dict)
async def reply_message(
    donation_id: str, payload: ReplyRequest, creator: CurrentCreator, session: SessionDep
):
    donation = await _owned(session, donation_id, creator.id)
    if donation.status != "verified":
        raise ValidationError(
            "Hanya dukungan terverifikasi yang bisa dibalas", code="DONATION_NOT_VERIFIED"
        )
    donation.reply_message = payload.reply
    donation.replied_at = datetime.now(timezone.utc)
    await session.commit()
    return {"data": {"id": donation.id, "replied_at": donation.replied_at}}


@router.post("/donations/{donation_id}/review", response_model=dict)
async def review_donation(
    donation_id: str, payload: ReviewRequest, creator: CurrentCreator, session: SessionDep
):
    donation = await _owned(session, donation_id, creator.id)
    if donation.status != "review":
        raise ValidationError("Transaksi tidak dalam status review", code="INVALID_STATE")
    if payload.decision not in ("accept", "reject"):
        raise ValidationError("decision harus accept atau reject", code="VALIDATION_ERROR")

    donation.status = "verified" if payload.decision == "accept" else "rejected"
    if payload.decision == "accept":
        donation.paid_at = donation.paid_at or datetime.now(timezone.utc)
    await session.commit()
    return {"data": {"id": donation.id, "status": donation.status}}
