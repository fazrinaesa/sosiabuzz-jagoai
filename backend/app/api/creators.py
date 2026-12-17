"""Profil & pengaturan kreator (PRD F-11), plus halaman publik (F-03)."""
import re

from fastapi import APIRouter
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from ..deps import CurrentCreator, SessionDep
from ..errors import ConflictError, NotFoundError, ValidationError
from ..models import Creator, CreatorSettings, Donation, Goal
from ..schemas import (
    CreatorMe,
    GoalOut,
    MessageBrief,
    PublicCreator,
    SettingsOut,
    SettingsUpdate,
    SupporterBrief,
)
from ..services.fees import compute_fees

router = APIRouter(tags=["creators"])
HANDLE_PATTERN = re.compile(r"^[a-z0-9_]{3,30}$")
RESERVED_HANDLES = {"admin", "api", "kreator", "masuk", "overlay", "uploads", "support", "static"}


def _valid_handle(value: str) -> str:
    if not isinstance(value, str):
        raise ValidationError("Username tidak valid", code="INVALID_HANDLE")
    handle = value.strip().lower()
    if not HANDLE_PATTERN.fullmatch(handle) or handle in RESERVED_HANDLES:
        raise ValidationError("Username harus 3-30 karakter: huruf kecil, angka, atau _", code="INVALID_HANDLE")
    return handle


def _settings_out(s: CreatorSettings) -> SettingsOut:
    return SettingsOut(
        min_donation_amount=s.min_donation_amount,
        donate_button_text=s.donate_button_text,
        show_total_collected=s.show_total_collected,
        show_top_supporters=s.show_top_supporters,
        show_messages=s.show_messages,
        service_fee_borne_by=s.service_fee_borne_by,
        gateway_fee_borne_by=s.gateway_fee_borne_by,
        alert_duration_seconds=s.alert_duration_seconds,
        overlay_theme=s.overlay_theme,
        overlay_animation=s.overlay_animation,
        overlay_sound=s.overlay_sound,
        overlay_background_color=s.overlay_background_color,
        overlay_background_url=s.overlay_background_url,
        profanity_filter=s.profanity_filter,
        banned_words=[w for w in (s.banned_words or "").split(",") if w],
        alert_sound_enabled=s.alert_sound_enabled,
        tts_enabled=s.tts_enabled,
        tts_min_amount=s.tts_min_amount,
        gif_enabled=s.gif_enabled,
        email_notifications=s.email_notifications,
        page_cover_url=s.page_cover_url,
        page_cover_color=s.page_cover_color or "#2f5bb7",
        page_support_button_text=s.page_support_button_text or "Dukung sekarang",
        page_message=s.page_message,
        page_thankyou_message=s.page_thankyou_message,
        page_show_goal=bool(s.page_show_goal),
        page_show_quick_amounts=bool(s.page_show_quick_amounts),
        page_show_trust_badges=bool(s.page_show_trust_badges),
        page_custom_enabled=bool(s.page_custom_enabled),
        page_custom_button_text=s.page_custom_button_text or "Traktir Kopi",
        page_custom_item_name=s.page_custom_item_name or "Kopi",
        page_custom_item_image=s.page_custom_item_image,
        page_custom_item_price=s.page_custom_item_price or 0,
        page_supporter_goal=bool(s.page_supporter_goal),
        page_supporter_goal_title=s.page_supporter_goal_title,
        page_supporter_goal_target=s.page_supporter_goal_target or 0,
        page_supporter_goal_desc=s.page_supporter_goal_desc,
    )


async def _get_settings(session, creator_id: str) -> CreatorSettings:
    s = await session.scalar(
        select(CreatorSettings).where(CreatorSettings.creator_id == creator_id)
    )
    if s is None:
        s = CreatorSettings(creator_id=creator_id)
        session.add(s)
        await session.flush()
    return s


@router.get("/creators/me", response_model=dict)
async def get_me(creator: CurrentCreator, session: SessionDep):
    s = await _get_settings(session, creator.id)
    return {
        "data": CreatorMe(
            id=creator.id,
            handle=creator.handle,
            display_name=creator.display_name,
            bio=creator.bio,
            avatar_url=creator.avatar_url,
            email_verified=creator.email_verified_at is not None,
            onboarded=creator.email_verified_at is not None,
            settings=_settings_out(s),
        ).model_dump()
    }


@router.patch("/creators/me", response_model=dict)
async def update_me(creator: CurrentCreator, session: SessionDep, payload: dict):
    allowed = {"display_name", "bio", "avatar_url"}
    if "handle" in payload:
        handle = _valid_handle(payload["handle"])
        existing = await session.scalar(select(Creator.id).where(Creator.handle == handle, Creator.id != creator.id))
        if existing:
            raise ConflictError("Username sudah dipakai", code="HANDLE_TAKEN")
        creator.handle = handle
    for key, value in payload.items():
        if key in allowed:
            setattr(creator, key, value)
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise ConflictError("Username sudah dipakai", code="HANDLE_TAKEN")
    return {"data": {"id": creator.id, "handle": creator.handle, **{k: getattr(creator, k) for k in allowed}}}


@router.get("/creators/handle-available/{handle}", response_model=dict)
async def handle_available(handle: str, creator: CurrentCreator, session: SessionDep):
    normalized = _valid_handle(handle)
    existing = await session.scalar(select(Creator.id).where(Creator.handle == normalized, Creator.id != creator.id))
    return {"data": {"handle": normalized, "available": existing is None}}


@router.patch("/creators/me/settings", response_model=dict)
async def update_settings(creator: CurrentCreator, session: SessionDep, payload: SettingsUpdate):
    s = await _get_settings(session, creator.id)

    for key in ("service_fee_borne_by", "gateway_fee_borne_by"):
        value = getattr(payload, key)
        if value is not None and value not in ("creator", "supporter"):
            raise ValidationError(f"{key} harus creator atau supporter", code="VALIDATION_ERROR")

    if payload.overlay_animation is not None and payload.overlay_animation not in {"slide", "shake", "pop", "fade"}:
        raise ValidationError("Animasi overlay tidak dikenal", code="VALIDATION_ERROR")
    if payload.overlay_sound is not None and payload.overlay_sound not in {"bell", "chime", "pop", "silent"}:
        raise ValidationError("Suara overlay tidak dikenal", code="VALIDATION_ERROR")
    if payload.overlay_background_color is not None and not re.fullmatch(r"#[0-9a-fA-F]{6}", payload.overlay_background_color):
        raise ValidationError("Warna latar tidak valid", code="VALIDATION_ERROR")

    data = payload.model_dump(exclude_unset=True)
    banned = data.pop("banned_words", None)

    for key, value in data.items():
        if value is not None:
            setattr(s, key, value)

    if banned is not None:
        s.banned_words = ",".join(banned)

    await session.commit()
    return {"data": _settings_out(s).model_dump()}


# ------------------------------------------------------------------ publik
@router.get("/public/{handle}/overlay-settings", response_model=dict)
async def public_overlay_settings(handle: str, session: SessionDep):
    creator = await session.scalar(select(Creator).where(Creator.handle == handle, Creator.deleted_at.is_(None)))
    if creator is None:
        raise NotFoundError("Kreator tidak ditemukan", code="CREATOR_NOT_FOUND")
    s = await _get_settings(session, creator.id)
    return {"data": {
        "overlay_theme": s.overlay_theme,
        "overlay_animation": s.overlay_animation,
        "overlay_sound": s.overlay_sound,
        "overlay_background_color": s.overlay_background_color,
        "overlay_background_url": s.overlay_background_url,
        "alert_duration_seconds": s.alert_duration_seconds,
        "alert_sound_enabled": s.alert_sound_enabled,
        "profanity_filter": s.profanity_filter,
        "banned_words": [w for w in (s.banned_words or "").split(",") if w],
    }}


@router.get("/public/{handle}", response_model=dict)
async def public_page(handle: str, session: SessionDep):
    creator = await session.scalar(
        select(Creator).where(Creator.handle == handle, Creator.deleted_at.is_(None))
    )
    if creator is None:
        raise NotFoundError("Kreator tidak ditemukan", code="CREATOR_NOT_FOUND")

    s = await _get_settings(session, creator.id)

    verified = (
        await session.scalars(
            select(Donation).where(
                Donation.creator_id == creator.id,
                Donation.status == "verified",
                Donation.deleted_at.is_(None),
            )
        )
    ).all()

    total = sum(d.amount for d in verified)
    names = {("Anonim" if d.is_anonymous else d.supporter_name) for d in verified}

    goal_row = await session.scalar(
        select(Goal).where(Goal.creator_id == creator.id, Goal.is_active.is_(True))
    )
    goal = None
    if goal_row:
        pct = round(total / goal_row.target_amount * 100, 1) if goal_row.target_amount else 0.0
        goal = GoalOut(
            title=goal_row.title,
            description=goal_row.description,
            target_amount=goal_row.target_amount,
            current_amount=total,
            percentage=min(pct, 100.0),
        )

    # Top supporters: agregasi per nama, anonim digabung.
    agg: dict[str, dict] = {}
    for d in verified:
        name = "Anonim" if d.is_anonymous else d.supporter_name
        row = agg.setdefault(name, {"name": name, "total": 0, "is_anonymous": d.is_anonymous})
        row["total"] += d.amount
    top = sorted(agg.values(), key=lambda r: r["total"], reverse=True)[:10]

    recent = [
        MessageBrief(
            name="Anonim" if d.is_anonymous else d.supporter_name,
            amount=d.amount,
            message=d.message,
            created_at=d.created_at,
        )
        for d in sorted(verified, key=lambda d: d.created_at, reverse=True)[:5]
        if d.message_visible
    ]

    return {
        "data": PublicCreator(
            handle=creator.handle,
            display_name=creator.display_name,
            bio=creator.bio,
            avatar_url=creator.avatar_url,
            donate_button_text=s.donate_button_text,
            min_donation_amount=s.min_donation_amount,
            total_collected=total if s.show_total_collected else None,
            supporter_count=len(names) if s.show_supporter_count else None,
            goal=goal if s.show_total_collected and s.page_show_goal else None,
            top_supporters=[SupporterBrief(**r) for r in top] if s.show_top_supporters else [],
            recent_messages=recent if s.show_messages else [],
            cover_url=s.page_cover_url,
            cover_color=s.page_cover_color or "#2f5bb7",
            support_button_text=s.page_support_button_text or "Dukung sekarang",
            page_message=s.page_message,
            thankyou_message=s.page_thankyou_message,
            show_goal=bool(s.page_show_goal),
            show_quick_amounts=bool(s.page_show_quick_amounts),
            show_trust_badges=bool(s.page_show_trust_badges),
            custom_enabled=bool(s.page_custom_enabled),
            custom_button_text=s.page_custom_button_text or "Traktir Kopi",
            custom_item_name=s.page_custom_item_name or "Kopi",
            custom_item_image=s.page_custom_item_image,
            custom_item_price=s.page_custom_item_price or 0,
            supporter_goal=bool(s.page_supporter_goal),
            supporter_goal_title=s.page_supporter_goal_title,
            supporter_goal_target=s.page_supporter_goal_target or 0,
            supporter_goal_desc=s.page_supporter_goal_desc,
        ).model_dump()
    }
