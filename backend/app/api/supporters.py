"""Daftar pendukung (PRD F-08) dan token overlay (F-06)."""
import secrets

from fastapi import APIRouter, Query
from sqlalchemy import select

from ..deps import CurrentCreator, SessionDep
from ..errors import NotFoundError, ValidationError
from ..models import BlockedSupporter, Donation, OverlayToken
from ..services.fees import mask_email

router = APIRouter(tags=["supporters"])

OVERLAY_KINDS = ("alert", "top10", "recent", "goal", "qr")


@router.get("/supporters", response_model=dict)
async def list_supporters(
    creator: CurrentCreator,
    session: SessionDep,
    sort: str = Query(default="total"),
):
    rows = (
        await session.scalars(
            select(Donation).where(
                Donation.creator_id == creator.id,
                Donation.status == "verified",
                Donation.deleted_at.is_(None),
            )
        )
    ).all()

    blocked = set(
        (
            await session.scalars(
                select(BlockedSupporter.name).where(BlockedSupporter.creator_id == creator.id)
            )
        ).all()
    )

    agg: dict[str, dict] = {}
    for d in rows:
        name = "Anonim" if d.is_anonymous else d.supporter_name
        item = agg.setdefault(
            name,
            {
                "name": name,
                "email_masked": mask_email(d.supporter_email),
                "total_amount": 0,
                "donation_count": 0,
                "first_donation_at": d.created_at,
                "last_donation_at": d.created_at,
                "is_anonymous": d.is_anonymous,
                "is_blocked": name in blocked,
            },
        )
        item["total_amount"] += d.amount
        item["donation_count"] += 1
        if d.created_at < item["first_donation_at"]:
            item["first_donation_at"] = d.created_at
        if d.created_at > item["last_donation_at"]:
            item["last_donation_at"] = d.created_at

    data = list(agg.values())
    if sort == "count":
        data.sort(key=lambda r: r["donation_count"], reverse=True)
    elif sort == "recent":
        data.sort(key=lambda r: r["last_donation_at"], reverse=True)
    else:
        data.sort(key=lambda r: r["total_amount"], reverse=True)

    return {"data": data, "meta": {"page": 1, "per_page": len(data), "total": len(data)}}


@router.post("/supporters/block", response_model=dict)
async def block_supporter(payload: dict, creator: CurrentCreator, session: SessionDep):
    name = (payload.get("name") or "").strip()
    if not name:
        raise ValidationError("Nama pendukung wajib diisi", code="VALIDATION_ERROR")
    if name == "Anonim":
        raise ValidationError(
            "Pendukung anonim tidak bisa diblokir per nama", code="ANONYMOUS_CANNOT_BLOCK"
        )

    existing = await session.scalar(
        select(BlockedSupporter).where(
            BlockedSupporter.creator_id == creator.id, BlockedSupporter.name == name
        )
    )
    if existing is None:
        session.add(BlockedSupporter(creator_id=creator.id, name=name))
        await session.commit()
    return {"data": {"name": name, "is_blocked": True}}


@router.delete("/supporters/block", response_model=dict)
async def unblock_supporter(
    creator: CurrentCreator, session: SessionDep, name: str = Query(...)
):
    row = await session.scalar(
        select(BlockedSupporter).where(
            BlockedSupporter.creator_id == creator.id, BlockedSupporter.name == name
        )
    )
    if row is not None:
        await session.delete(row)
        await session.commit()
    return {"data": {"name": name, "is_blocked": False}}


@router.get("/overlay-tokens", response_model=dict)
async def list_overlay_tokens(creator: CurrentCreator, session: SessionDep):
    rows = (
        await session.scalars(select(OverlayToken).where(OverlayToken.creator_id == creator.id))
    ).all()

    # Pastikan semua jenis overlay punya token.
    existing = {r.kind: r for r in rows}
    created = False
    for kind in OVERLAY_KINDS:
        if kind not in existing:
            row = OverlayToken(
                creator_id=creator.id, token=secrets.token_urlsafe(24), kind=kind
            )
            session.add(row)
            existing[kind] = row
            created = True
    if created:
        await session.commit()

    return {
        "data": [
            {"kind": k, "token": existing[k].token, "is_active": existing[k].is_active}
            for k in OVERLAY_KINDS
            if k in existing
        ]
    }


@router.post("/overlay-tokens/{kind}/rotate", response_model=dict)
async def rotate_token(kind: str, creator: CurrentCreator, session: SessionDep):
    if kind not in OVERLAY_KINDS:
        raise NotFoundError("Jenis overlay tidak dikenal", code="OVERLAY_KIND_UNKNOWN")

    row = await session.scalar(
        select(OverlayToken).where(
            OverlayToken.creator_id == creator.id, OverlayToken.kind == kind
        )
    )
    if row is None:
        row = OverlayToken(creator_id=creator.id, token=secrets.token_urlsafe(24), kind=kind)
        session.add(row)
    else:
        row.token = secrets.token_urlsafe(24)
    await session.commit()
    return {"data": {"kind": kind, "token": row.token}}
