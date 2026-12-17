"""Analitik (PRD F-10) dan target dukungan (F-13)."""
from datetime import date, datetime, time, timezone

from fastapi import APIRouter
from sqlalchemy import select

from ..deps import CurrentCreator, SessionDep
from ..errors import NotFoundError, ValidationError
from ..models import Donation, Goal
from ..schemas import AnalyticsDaily, AnalyticsSummary, GoalCreate, GoalOut, GoalUpdate

router = APIRouter(tags=["analytics"])


@router.get("/analytics/summary", response_model=dict)
async def summary(
    creator: CurrentCreator,
    session: SessionDep,
    date_from: date | None = None,
    date_to: date | None = None,
):
    if date_from and date_to and date_to < date_from:
        raise ValidationError("Tanggal akhir lebih awal dari tanggal awal", code="INVALID_DATE_RANGE")

    stmt = select(Donation).where(
        Donation.creator_id == creator.id,
        Donation.status == "verified",
        Donation.deleted_at.is_(None),
    )
    rows = (await session.scalars(stmt)).all()

    def _dt(d: Donation) -> datetime:
        value = d.paid_at or d.created_at
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)

    if date_from:
        rows = [d for d in rows if _dt(d).date() >= date_from]
    if date_to:
        rows = [d for d in rows if _dt(d).date() <= date_to]

    total = sum(d.amount for d in rows)
    supporters = {("Anonim" if d.is_anonymous else d.supporter_name) for d in rows}

    daily: dict[str, dict] = {}
    by_hour = [0] * 24
    by_method: dict[str, int] = {}

    for d in rows:
        key = _dt(d).date().isoformat()
        bucket = daily.setdefault(key, {"date": key, "earnings": 0, "transactions": 0})
        bucket["earnings"] += d.amount
        bucket["transactions"] += 1
        by_hour[_dt(d).hour] += 1
        method = d.payment_method or "QRIS"
        by_method[method] = by_method.get(method, 0) + d.amount

    return {
        "data": AnalyticsSummary(
            total_earnings=total,
            total_transactions=len(rows),
            unique_supporters=len(supporters),
            average_transaction=round(total / len(rows)) if rows else 0,
            daily=[AnalyticsDaily(**v) for v in sorted(daily.values(), key=lambda x: x["date"])],
            by_hour=[{"hour": h, "transactions": c} for h, c in enumerate(by_hour)],
            by_payment_method=[
                {"method": m, "amount": v} for m, v in sorted(by_method.items(), key=lambda x: -x[1])
            ],
        ).model_dump()
    }


@router.get("/goals", response_model=dict)
async def list_goals(creator: CurrentCreator, session: SessionDep):
    rows = (
        await session.scalars(
            select(Goal).where(Goal.creator_id == creator.id, Goal.deleted_at.is_(None))
        )
    ).all()

    verified = (
        await session.scalars(
            select(Donation).where(
                Donation.creator_id == creator.id, Donation.status == "verified"
            )
        )
    ).all()
    collected = sum(d.amount for d in verified)

    out = []
    for g in rows:
        pct = round(collected / g.target_amount * 100, 1) if g.target_amount else 0.0
        out.append(
            GoalOut(
                title=g.title,
                description=g.description,
                target_amount=g.target_amount,
                current_amount=collected,
                percentage=min(pct, 100.0),
            ).model_dump()
        )
    return {"data": out}


@router.post("/goals", response_model=dict)
async def create_goal(payload: GoalCreate, creator: CurrentCreator, session: SessionDep):
    goal = Goal(
        creator_id=creator.id,
        title=payload.title,
        description=payload.description,
        target_amount=payload.target_amount,
    )
    session.add(goal)
    await session.commit()
    return {
        "data": {
            "id": goal.id,
            "title": goal.title,
            "target_amount": goal.target_amount,
        }
    }


@router.patch("/goals", response_model=dict)
async def update_active_goal(
    payload: GoalUpdate, creator: CurrentCreator, session: SessionDep
):
    """Upsert target aktif — satu kreator punya satu target berjalan.

    Frontend mengelola satu target (judul + nominal), jadi endpoint ini
    membuat baris baru bila belum ada, bukan menuntut ID dari klien.
    """
    goal = await session.scalar(
        select(Goal).where(
            Goal.creator_id == creator.id,
            Goal.is_active.is_(True),
            Goal.deleted_at.is_(None),
        )
    )
    data = payload.model_dump(exclude_unset=True)

    if goal is None:
        goal = Goal(
            creator_id=creator.id,
            title=data.get("title") or "Target dukungan",
            target_amount=data.get("target_amount") or 0,
        )
        session.add(goal)
    else:
        for key, value in data.items():
            if value is not None:
                setattr(goal, key, value)

    await session.commit()
    return {
        "data": {
            "id": goal.id,
            "title": goal.title,
            "target_amount": goal.target_amount,
            "is_active": goal.is_active,
        }
    }
