"""Catat donasi lunas sekali saja setelah bukti gateway tervalidasi."""
from datetime import datetime, timezone

from sqlalchemy import select

from ..models import Donation, LedgerEntry


async def settle_paid(session, donation: Donation, *, amount: int, paid_at: datetime | None = None, payment_method: str | None = None) -> str:
    donation = await session.scalar(select(Donation).where(Donation.id == donation.id).with_for_update())
    if amount != donation.total_paid:
        donation.status = "review"
        donation.review_reason = "nominal_mismatch"
        await session.commit()
        return "review"

    existing = await session.scalar(select(LedgerEntry.id).where(
        LedgerEntry.donation_id == donation.id,
        LedgerEntry.entry_type == "donation_credit",
    ).limit(1))
    if not existing:
        session.add(LedgerEntry(
            creator_id=donation.creator_id,
            donation_id=donation.id,
            entry_type="donation_credit",
            amount=donation.net_amount,
            description=f"Dukungan {donation.supporter_name}",
        ))
    donation.status = "verified"
    donation.paid_at = paid_at or donation.paid_at or datetime.now(timezone.utc)
    if payment_method:
        donation.payment_method = payment_method
    await session.commit()
    return "verified"
