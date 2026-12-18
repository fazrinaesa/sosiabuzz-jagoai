"""Login Google (PRD F-01, ekstensi).

Alur OAuth Authorization Code Flow:
1. Frontend dapat `code` dari Google Sign-In button (Google Identity Services).
2. Frontend kirim code ke POST /auth/google.
3. Backend tukar code → access token + userinfo lewat backend-to-backend
   (client_secret tidak pernah ke browser).
4. Buat/cari kreator berdasarkan google_sub, terbitkan JWT.

Bila google_client_id kosong, endpoint mengembalikan 503 agar frontend tahu
fitur belum dikonfigurasi — bukan error tak terduga.
"""
import httpx
from fastapi import APIRouter, Request
from pydantic import BaseModel

from ..config import settings
from ..deps import SessionDep
from ..errors import AppError
from ..models import Creator, CreatorSettings
from ..schemas import CreatorPublic, LoginResponse
from ..api.auth import _issue_tokens, _naive_utc
from sqlalchemy import select
from datetime import datetime, timezone

router = APIRouter(prefix="/auth", tags=["auth"])

GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo"


class GoogleLoginRequest(BaseModel):
    code: str


class GoogleConfigResponse(BaseModel):
    enabled: bool
    client_id: str


def _google_enabled() -> bool:
    return bool(settings.google_client_id and settings.google_client_secret)


async def _exchange_code(code: str) -> dict:
    """Tukar authorization code dengan access token dari Google."""
    payload = {
        "code": code,
        "client_id": settings.google_client_id,
        "client_secret": settings.google_client_secret,
        "redirect_uri": settings.google_oauth_redirect_url,
        "grant_type": "authorization_code",
    }
    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.post(GOOGLE_TOKEN_URL, data=payload)
    if resp.status_code != 200:
        raise AppError(
            "Gagal menukar kode Google",
            code="GOOGLE Exchange gagal: " + resp.text[:200],
            details=[{"status": resp.status_code}],
        )
    return resp.json()


async def _fetch_userinfo(access_token: str) -> dict:
    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.get(
            GOOGLE_USERINFO_URL, headers={"Authorization": f"Bearer {access_token}"}
        )
    if resp.status_code != 200:
        raise AppError("Gagal mengambil profil Google", code="GOOGLE_USERINFO_FAILED")
    return resp.json()


def _handle_from_name(name: str, session) -> str:
    """Buat handle unik dari nama tampilan."""
    base = "".join(c for c in name.lower() if c.isalnum())[:20] or "kreator"
    handle = base
    n = 1
    # Cek sinkronus di SQLite — cukup untuk vol. rendah; produksi pakai Postgres.
    while session.scalar(select(Creator).where(Creator.handle == handle)):
        n += 1
        handle = f"{base}{n}"
    return handle


@router.get("/google/config", response_model=dict)
async def google_config():
    """Frontend pakai ini untuk tahu apakah tombol Google harus tampil."""
    return {
        "data": GoogleConfigResponse(
            enabled=_google_enabled(),
            client_id=settings.google_client_id,
        ).model_dump()
    }


@router.post("/google", response_model=dict)
async def google_login(payload: GoogleLoginRequest, session: SessionDep, request: Request):
    if not _google_enabled():
        raise AppError(
            "Login Google belum dikonfigurasi",
            code="GOOGLE_NOT_CONFIGURED",
            status_code=503,
        )

    tokens = await _exchange_code(payload.code)
    user_info = await _fetch_userinfo(tokens["access_token"])

    google_sub = user_info.get("sub")
    if not google_sub:
        raise AppError("Respons Google tidak valid", code="GOOGLE_INVALID_RESPONSE")

    email = user_info.get("email", "")
    name = user_info.get("name", email.split("@")[0] if email else "Kreator")
    picture = user_info.get("picture")

    # Cari kreator yang sudah terhubung Google.
    creator = await session.scalar(
        select(Creator).where(Creator.google_sub == google_sub, Creator.deleted_at.is_(None))
    )

    if creator is None:
        # Cari berdasarkan email — mungkin sudah daftar manual lalu hubungkan.
        creator = await session.scalar(
            select(Creator).where(Creator.email == email, Creator.deleted_at.is_(None))
        )
        if creator:
            creator.google_sub = google_sub
            creator.google_picture = picture
            if creator.email_verified_at is None:
                # Google sudah memverifikasi email.
                creator.email_verified_at = datetime.now(timezone.utc)
        else:
            # Buat akun baru — email Google sudah terverifikasi.
            handle = _handle_from_name(name, session)
            creator = Creator(
                email=email,
                password_hash="!",  # tidak pakai password
                handle=handle,
                display_name=name,
                avatar_url=picture,
                email_verified_at=datetime.now(timezone.utc),
                google_sub=google_sub,
                google_picture=picture,
            )
            session.add(creator)
            await session.flush()
            session.add(CreatorSettings(creator_id=creator.id))

    creator.failed_login_count = 0
    creator.locked_until = None
    access, refresh = await _issue_tokens(session, creator, request, method="google")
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
                onboarded=True,
            ),
        ).model_dump()
    }
