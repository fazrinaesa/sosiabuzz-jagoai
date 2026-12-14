"""Webhook JagoAI Pay (PRD F-05).

Tiga pengaman wajib, berurutan:
1. Verifikasi signature HMAC + toleransi waktu.
2. Idempotensi lewat event_id — retry dari provider itu normal.
3. Cocokkan nominal; jika beda, tandai `review` alih-alih verified.
"""
import json
from datetime import datetime, timezone

from fastapi import APIRouter, Header, Request
from sqlalchemy import select

from ..config import settings
from ..db import SessionLocal
from ..errors import UnauthorizedError
from ..models import Donation, LedgerEntry, PaymentEvent
from ..schemas import WebhookPayload
from ..security import verify_webhook_signature

router = APIRouter(prefix="/webhooks", tags=["webhooks"])


async def _record_event(
    event_id: str, event_type: str, signature_ok: bool, donation_id: str | None
) -> bool:
    """Simpan event; return False bila event_id sudah pernah diproses."""
    async with SessionLocal() as session:
        existing = await session.scalar(
            select(PaymentEvent).where(PaymentEvent.event_id == event_id)
        )
        if existing:
            return False
        session.add(
            PaymentEvent(
                event_id=event_id,
                event_type=event_type,
                donation_id=donation_id,
                signature_ok=signature_ok,
                processed_at=datetime.now(timezone.utc),
            )
        )
        await session.commit()
        return True


@router.post("/jagoai-pay", response_model=dict)
async def jagoai_pay_webhook(
    request: Request,
    x_jagoaipay_signature: str | None = Header(default=None, alias="X-JagoaiPay-Signature"),
    x_jagoaipay_timestamp: str | None = Header(default=None, alias="X-JagoaiPay-Timestamp"),
):
    raw = await request.body()

    # 1. Signature
    if not verify_webhook_signature(raw, x_jagoaipay_timestamp or "", x_jagoaipay_signature or ""):
        raise UnauthorizedError("Signature tidak valid", code="INVALID_SIGNATURE")

    if x_jagoaipay_timestamp:
        try:
            ts = int(x_jagoaipay_timestamp)
        except ValueError as exc:
            raise UnauthorizedError("Timestamp tidak valid") from exc
        skew = abs(datetime.now(timezone.utc).timestamp() - ts)
        if skew > settings.pay_webhook_tolerance_seconds:
            raise UnauthorizedError("Timestamp kedaluwarsa", code="INVALID_SIGNATURE")

    payload = WebhookPayload(**json.loads(raw))

    async with SessionLocal() as session:
        donation = await session.scalar(
            select(Donation).where(Donation.app_order_id == payload.data.app_order_id)
        )

        # 2. Idempotensi — event yang sama tidak diproses dua kali.
        fresh = await _record_event(
            payload.event_id, payload.event_type, True, donation.id if donation else None
        )
        if not fresh:
            return {"received": True, "duplicate": True}

        if donation is None:
            # Balas 200 agar provider tidak retry tanpa akhir untuk order asing.
            return {"received": True, "ignored": "order_not_found"}

        if payload.event_type != "charge.paid":
            return {"received": True, "ignored": payload.event_type}

        # 3. Nominal harus cocok. Beda nominal = perlu keputusan manusia.
        if payload.data.amount != donation.total_paid:
            donation.status = "review"
            donation.review_reason = "nominal_mismatch"
            await session.commit()
            return {"received": True, "status": "review"}

        if donation.status == "verified":
            return {"received": True, "already_verified": True}

        donation.status = "verified"
        donation.paid_at = payload.data.paid_at or datetime.now(timezone.utc)
        if payload.data.payment_method:
            donation.payment_method = payload.data.payment_method

        # Ledger: satu kredit per donasi terverifikasi.
        session.add(
            LedgerEntry(
                creator_id=donation.creator_id,
                donation_id=donation.id,
                entry_type="donation_credit",
                amount=donation.net_amount,
                description=f"Dukungan {donation.supporter_name}",
            )
        )
        await session.commit()

    return {"received": True, "status": "verified"}
