"""Autentikasi kreator (PRD F-01)."""
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Request, status
from sqlalchemy import select

from ..config import settings
from ..deps import CurrentCreator, SessionDep
from ..errors import ConflictError, ForbiddenError, UnauthorizedError, ValidationError
from ..models import Creator, CreatorSettings, LoginSession, RefreshToken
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


async def _issue_tokens(session, creator: Creator, request: Request, *, method: str = "email", session_id: str | None = None) -> tuple[str, str]:
    if session_id is None:
        login_session = LoginSession(
            creator_id=creator.id,
            method=method,
            ip_address=request.client.host if request.client else None,
            user_agent=request.headers.get("user-agent", "")[:255],
        )
        session.add(login_session)
        await session.flush()
        session_id = login_session.id
    else:
        login_session = await session.get(LoginSession, session_id)
        if login_session and login_session.creator_id == creator.id:
            login_session.last_used_at = datetime.now(timezone.utc)
    access = create_access_token(creator.id)
    refresh, expires = create_refresh_token(creator.id)
    session.add(
        RefreshToken(
            creator_id=creator.id,
            session_id=session_id,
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
async def login(payload: LoginRequest, session: SessionDep, request: Request):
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
    access, refresh = await _issue_tokens(session, creator, request)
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
async def refresh(payload: RefreshRequest, session: SessionDep, request: Request):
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

    access, new_refresh = await _issue_tokens(session, creator, request, session_id=row.session_id)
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
        if row.session_id:
            login_session = await session.get(LoginSession, row.session_id)
            if login_session and login_session.creator_id == row.creator_id:
                login_session.ended_at = datetime.now(timezone.utc)
        await session.commit()


@router.get("/sessions", response_model=dict)
async def list_sessions(creator: CurrentCreator, session: SessionDep):
    rows = (await session.scalars(
        select(LoginSession).where(LoginSession.creator_id == creator.id)
        .order_by(LoginSession.created_at.desc()).limit(20)
    )).all()
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    result = []
    for row in rows:
        active_token = await session.scalar(select(RefreshToken.id).where(
            RefreshToken.session_id == row.id,
            RefreshToken.revoked_at.is_(None),
            RefreshToken.expires_at > now,
        ).limit(1))
        result.append({
            "id": row.id,
            "method": row.method,
            "ip_address": row.ip_address,
            "user_agent": row.user_agent,
            "created_at": row.created_at.isoformat(),
            "last_used_at": row.last_used_at.isoformat(),
            "active": row.ended_at is None and active_token is not None,
        })
    return {"data": {"active_count": sum(item["active"] for item in result), "sessions": result}}


@router.post("/verify-email", response_model=dict)
async def verify_email(creator: CurrentCreator, session: SessionDep):
    """Stub verifikasi: menandai email terverifikasi.

    Di production endpoint ini dipicu oleh tautan bertoken yang dikirim via email.
    """
    if creator.email_verified_at is None:
        creator.email_verified_at = datetime.now(timezone.utc)
        await session.commit()
    return {"data": {"email_verified": True}}
