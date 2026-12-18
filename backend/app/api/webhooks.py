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
from ..models import Donation, PaymentEvent
from ..schemas import WebhookPayload
from ..security import verify_webhook_signature
from ..services.donation_settlement import settle_paid

router = APIRouter(prefix="/webhooks", tags=["webhooks"])


async def _record_event(
    session, event_id: str, event_type: str, signature_ok: bool, donation_id: str | None
) -> bool:
    """Simpan event; return False bila event_id sudah pernah diproses."""
    existing = await session.scalar(select(PaymentEvent.id).where(PaymentEvent.event_id == event_id))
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

    timestamp = x_jagoaipay_timestamp or (dict(part.split("=", 1) for part in (x_jagoaipay_signature or "").split(",") if "=" in part).get("t"))
    if timestamp:
        try:
            ts = int(timestamp)
        except ValueError as exc:
            raise UnauthorizedError("Timestamp tidak valid") from exc
        skew = abs(datetime.now(timezone.utc).timestamp() - ts)
        if skew > settings.pay_webhook_tolerance_seconds:
            raise UnauthorizedError("Timestamp kedaluwarsa", code="INVALID_SIGNATURE")

    payload = WebhookPayload(**json.loads(raw))

    async with SessionLocal() as session:
        order_id = payload.data.app_order_id or payload.data.metadata.get("orderId") or payload.data.metadata.get("appOrderId")
        donation = await session.scalar(select(Donation).where(Donation.app_order_id == order_id)) if order_id else None
        if donation is None and payload.data.pay_id:
            donation = await session.scalar(select(Donation).where(Donation.payment_reference == payload.data.pay_id))

        # 2. Idempotensi — event yang sama tidak diproses dua kali.
        fresh = await _record_event(
            session, payload.event_id, payload.event_type, True, donation.id if donation else None
        )
        if not fresh:
            return {"received": True, "duplicate": True}

        if donation is None:
            # Balas 200 agar provider tidak retry tanpa akhir untuk order asing.
            await session.commit()
            return {"received": True, "ignored": "order_not_found"}

        if payload.data.pay_id and donation.payment_reference != payload.data.pay_id:
            await session.commit()
            return {"received": True, "ignored": "pay_id_mismatch"}

        if payload.event_type != "charge.paid":
            await session.commit()
            return {"received": True, "ignored": payload.event_type}

        # 3. Nominal harus cocok dan kredit ledger dicatat sekali saja.
        if donation.status == "verified":
            await session.commit()
            return {"received": True, "already_verified": True}
        result = await settle_paid(session, donation, amount=payload.data.amount, paid_at=payload.data.paid_at, payment_method=payload.data.payment_method)
    return {"received": True, "status": result}
