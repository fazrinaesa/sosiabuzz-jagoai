"""Saldo & pencairan (PRD F-09). Saldo dihitung dari ledger, bukan kolom statis."""
from datetime import datetime, timezone

from fastapi import APIRouter, status
from sqlalchemy import func, select

from ..config import settings
from ..deps import CurrentCreator, SessionDep
from ..errors import ValidationError
from ..models import Donation, LedgerEntry, Payout, PayoutAccount
from ..schemas import (
    BalanceOut,
    PayoutAccountCreate,
    PayoutAccountOut,
    PayoutCreate,
    PayoutOut,
)
from ..services.fees import mask_account

router = APIRouter(tags=["balance"])


async def _totals(session, creator_id: str) -> tuple[int, int, int, int, int]:
    """Return (earned, paid_out, in_flight).

    `earned` sengaja hanya menjumlah `donation_credit` agar angka penghasilan
    tidak ikut turun saat kreator mencairkan dana. Saldo tersedia dihitung dari
    SELURUH ledger (termasuk payout_debit), jadi payout tidak dipotong dua kali.
    """
    earned = await session.scalar(
        select(func.coalesce(func.sum(LedgerEntry.amount), 0)).where(
            LedgerEntry.creator_id == creator_id,
            LedgerEntry.entry_type == "donation_credit",
        )
    )
    ledger_total = await session.scalar(
        select(func.coalesce(func.sum(LedgerEntry.amount), 0)).where(
            LedgerEntry.creator_id == creator_id
        )
    )

    rows = (
        await session.execute(
            select(Payout.status, func.coalesce(func.sum(Payout.amount), 0))
            .where(Payout.creator_id == creator_id)
            .group_by(Payout.status)
        )
    ).all()
    by_status = {s: int(v) for s, v in rows}

    # Gross = nominal kotor dukungan terverifikasi, untuk menampilkan biaya layanan.
    gross = await session.scalar(
        select(func.coalesce(func.sum(Donation.amount), 0)).where(
            Donation.creator_id == creator_id,
            Donation.status == "verified",
            Donation.deleted_at.is_(None),
        )
    )

    # paid_out di sini hanya untuk tampilan; pengurangannya sudah ada di ledger.
    return (
        int(earned or 0),
        by_status.get("completed", 0),
        by_status.get("processing", 0),
        int(ledger_total or 0),
        int(gross or 0),
    )


@router.get("/balance", response_model=dict)
async def get_balance(creator: CurrentCreator, session: SessionDep):
    earned, paid_out, in_flight, ledger_total, gross = await _totals(session, creator.id)
    return {
        "data": BalanceOut(
            # ledger_total sudah memperhitungkan payout_debit.
            available=max(ledger_total, 0),
            in_flight=in_flight,
            earned=earned,
            service_fee=max(gross - earned, 0),
            total_withdrawn=paid_out,
        ).model_dump()
    }


@router.get("/payout-accounts", response_model=dict)
async def list_accounts(creator: CurrentCreator, session: SessionDep):
    rows = (
        await session.scalars(
            select(PayoutAccount).where(
                PayoutAccount.creator_id == creator.id, PayoutAccount.deleted_at.is_(None)
            )
        )
    ).all()
    return {
        "data": [
            PayoutAccountOut(
                id=a.id,
                account_type=a.account_type,
                bank_code=a.bank_code,
                account_number_masked=mask_account(a.account_number),
                account_name=a.account_name,
                is_verified=a.is_verified,
                is_default=a.is_default,
            ).model_dump()
            for a in rows
        ]
    }


@router.post("/payout-accounts", response_model=dict, status_code=status.HTTP_201_CREATED)
async def add_account(
    payload: PayoutAccountCreate, creator: CurrentCreator, session: SessionDep
):
    if payload.account_type not in ("bank", "ewallet"):
        raise ValidationError("account_type harus bank atau ewallet", code="VALIDATION_ERROR")

    account = PayoutAccount(
        creator_id=creator.id,
        account_type=payload.account_type,
        bank_code=payload.bank_code,
        account_number=payload.account_number,
        account_name=payload.account_name,
    )
    session.add(account)
    await session.commit()
    return {
        "data": {
            "id": account.id,
            "is_verified": False,
            "message": "Rekening akan diverifikasi",
        }
    }


@router.post("/payouts", response_model=dict, status_code=status.HTTP_201_CREATED)
async def create_payout(payload: PayoutCreate, creator: CurrentCreator, session: SessionDep):
    if payload.amount < settings.min_payout_amount:
        raise ValidationError(
            f"Minimal pencairan Rp{settings.min_payout_amount:,}".replace(",", "."),
            code="BELOW_MINIMUM_PAYOUT",
        )

    _earned, _paid_out, _in_flight, ledger_total, _gross = await _totals(session, creator.id)
    available = max(ledger_total, 0)
    if payload.amount > available:
        raise ValidationError(
            f"Saldo tidak mencukupi. Tersedia Rp{available:,}".replace(",", "."),
            code="INSUFFICIENT_BALANCE",
        )

    account = await session.get(PayoutAccount, payload.payout_account_id)
    if account is None or account.creator_id != creator.id:
        raise ValidationError("Rekening tidak ditemukan", code="VALIDATION_ERROR")

    payout = Payout(
        creator_id=creator.id,
        payout_account_id=account.id,
        amount=payload.amount,
        fee=settings.payout_fee,
        net_amount=payload.amount - settings.payout_fee,
        status="processing",
        otp_verified_at=datetime.now(timezone.utc),
    )
    session.add(payout)
    await session.flush()

    session.add(
        LedgerEntry(
            creator_id=creator.id,
            payout_id=payout.id,
            entry_type="payout_debit",
            amount=-payload.amount,
            description="Pencairan saldo",
        )
    )
    await session.commit()

    return {
        "data": {
            "payout_id": payout.id,
            "amount": payout.amount,
            "fee": payout.fee,
            "net_amount": payout.net_amount,
            "status": payout.status,
            "estimated_completion": "1 hari kerja",
        }
    }


@router.get("/payouts", response_model=dict)
async def list_payouts(creator: CurrentCreator, session: SessionDep):
    rows = (
        await session.scalars(
            select(Payout)
            .where(Payout.creator_id == creator.id)
            .order_by(Payout.created_at.desc())
        )
    ).all()

    # Sertakan label rekening agar riwayat bisa dibaca tanpa join manual.
    accounts = {
        a.id: a
        for a in (
            await session.scalars(
                select(PayoutAccount).where(PayoutAccount.creator_id == creator.id)
            )
        ).all()
    }

    def _label(payout: Payout) -> str | None:
        acc = accounts.get(payout.payout_account_id)
        if acc is None:
            return None
        bank = acc.bank_code or acc.account_type
        return f"{bank} · {mask_account(acc.account_number)}"

    return {
        "data": [
            {
                **PayoutOut(
                    id=p.id,
                    amount=p.amount,
                    fee=p.fee,
                    net_amount=p.net_amount,
                    status=p.status,
                    completed_at=p.completed_at,
                    created_at=p.created_at,
                ).model_dump(),
                "account": _label(p),
            }
            for p in rows
        ],
        "meta": {"page": 1, "per_page": len(rows), "total": len(rows)},
    }
