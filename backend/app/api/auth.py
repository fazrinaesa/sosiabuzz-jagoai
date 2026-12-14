"""Autentikasi kreator (PRD F-01)."""
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, status
from sqlalchemy import select

from ..config import settings
from ..deps import CurrentCreator, SessionDep
from ..errors import ConflictError, ForbiddenError, UnauthorizedError, ValidationError
from ..models import Creator, CreatorSettings, RefreshToken
from ..schemas import (
    CreatorPublic,
    LoginRequest,
    LoginResponse,
    RefreshRequest,
    RegisterRequest,
    RegisterResponse,
    TokenPair,
)
from ..security import (
    create_access_token,
    create_refresh_token,
    hash_password,
    hash_refresh_token,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["auth"])

MAX_FAILED = 5
LOCK_MINUTES = 15


def _naive_utc(dt: datetime) -> datetime:
    """SQLite mengembalikan datetime tanpa tz — samakan agar bisa dibandingkan."""
    return dt.replace(tzinfo=None) if dt.tzinfo else dt


async def _issue_tokens(session, creator: Creator) -> tuple[str, str]:
    access = create_access_token(creator.id)
    refresh, expires = create_refresh_token(creator.id)
    session.add(
        RefreshToken(
            creator_id=creator.id,
            token_hash=hash_refresh_token(refresh),
            expires_at=expires,
        )
    )
    return access, refresh


@router.post("/register", response_model=dict, status_code=status.HTTP_201_CREATED)
async def register(payload: RegisterRequest, session: SessionDep):
    existing = await session.scalar(select(Creator).where(Creator.email == payload.email))
    if existing:
        raise ConflictError("Email sudah terdaftar", code="EMAIL_ALREADY_REGISTERED")

    # Handle diturunkan dari nama, lalu diberi sufiks angka bila sudah dipakai.
    base = "".join(c for c in payload.display_name.lower() if c.isalnum())[:20] or "kreator"
    handle = base
    n = 1
    while await session.scalar(select(Creator).where(Creator.handle == handle)):
        n += 1
        handle = f"{base}{n}"

    creator = Creator(
        email=payload.email,
        password_hash=hash_password(payload.password),
        handle=handle,
        display_name=payload.display_name,
    )
    session.add(creator)
    await session.flush()
    session.add(CreatorSettings(creator_id=creator.id))
    await session.commit()

    return {
        "data": RegisterResponse(
            id=creator.id,
            email=creator.email,
            handle=creator.handle,
            email_verified=False,
            message="Cek email Anda untuk verifikasi",
        ).model_dump()
    }


@router.post("/login", response_model=dict)
async def login(payload: LoginRequest, session: SessionDep):
    creator = await session.scalar(select(Creator).where(Creator.email == payload.email))

    if creator is None or not verify_password(payload.password, creator.password_hash):
        if creator is not None:
            creator.failed_login_count += 1
            if creator.failed_login_count >= MAX_FAILED:
                creator.locked_until = datetime.now(timezone.utc) + timedelta(minutes=LOCK_MINUTES)
            await session.commit()
        raise UnauthorizedError("Email atau password tidak valid", code="INVALID_CREDENTIALS")

    if creator.locked_until and _naive_utc(creator.locked_until) > datetime.utcnow():
        raise ForbiddenError(
            f"Terlalu banyak percobaan. Coba lagi dalam {LOCK_MINUTES} menit.",
            code="ACCOUNT_LOCKED",
        )

    if creator.email_verified_at is None:
        raise ForbiddenError("Email belum diverifikasi", code="EMAIL_NOT_VERIFIED")

    creator.failed_login_count = 0
    creator.locked_until = None
    access, refresh = await _issue_tokens(session, creator)
    await session.commit()

    return {
        "data": LoginResponse(
            access_token=access,
            refresh_token=refresh,
            expires_in=settings.access_token_minutes * 60,
            creator=CreatorPublic(
                id=creator.id,
                handle=creator.handle,
                display_name=creator.display_name,
                onboarded=creator.email_verified_at is not None,
            ),
        ).model_dump()
    }


@router.post("/refresh", response_model=dict)
async def refresh(payload: RefreshRequest, session: SessionDep):
    token_hash = hash_refresh_token(payload.refresh_token)
    row = await session.scalar(select(RefreshToken).where(RefreshToken.token_hash == token_hash))

    if row is None or row.revoked_at is not None:
        raise UnauthorizedError("Refresh token tidak valid", code="INVALID_REFRESH_TOKEN")
    if _naive_utc(row.expires_at) < datetime.utcnow():
        raise UnauthorizedError("Refresh token kedaluwarsa", code="INVALID_REFRESH_TOKEN")

    # Rotasi: token lama langsung dicabut.
    row.revoked_at = datetime.now(timezone.utc)
    creator = await session.get(Creator, row.creator_id)
    if creator is None:
        raise UnauthorizedError("Kreator tidak ditemukan")

    access, new_refresh = await _issue_tokens(session, creator)
    await session.commit()

    return {
        "data": TokenPair(
            access_token=access,
            refresh_token=new_refresh,
            expires_in=settings.access_token_minutes * 60,
        ).model_dump()
    }


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(payload: RefreshRequest, session: SessionDep):
    token_hash = hash_refresh_token(payload.refresh_token)
    row = await session.scalar(select(RefreshToken).where(RefreshToken.token_hash == token_hash))
    if row and row.revoked_at is None:
        row.revoked_at = datetime.now(timezone.utc)
        await session.commit()


@router.post("/verify-email", response_model=dict)
async def verify_email(creator: CurrentCreator, session: SessionDep):
    """Stub verifikasi: menandai email terverifikasi.

    Di production endpoint ini dipicu oleh tautan bertoken yang dikirim via email.
    """
    if creator.email_verified_at is None:
        creator.email_verified_at = datetime.now(timezone.utc)
        await session.commit()
    return {"data": {"email_verified": True}}
