"""Keamanan: hashing password, JWT, dan signature webhook."""
import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

from jose import JWTError, jwt
from passlib.context import CryptContext

from .config import settings
from .errors import UnauthorizedError

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto", bcrypt__rounds=12)


def hash_password(raw: str) -> str:
    return pwd_context.hash(raw)


def verify_password(raw: str, hashed: str) -> bool:
    try:
        return pwd_context.verify(raw, hashed)
    except ValueError:
        return False


def _encode(sub: str, token_type: str, expires: timedelta) -> str:
    payload = {
        "sub": sub,
        "type": token_type,
        "exp": datetime.now(timezone.utc) + expires,
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def create_access_token(creator_id: str) -> str:
    return _encode(creator_id, "access", timedelta(minutes=settings.access_token_minutes))


def create_refresh_token(creator_id: str) -> tuple[str, datetime]:
    """Return (token, expires_at). Token acak — hanya hash-nya yang disimpan."""
    token = secrets.token_urlsafe(48)
    expires = datetime.now(timezone.utc) + timedelta(days=settings.refresh_token_days)
    return token, expires


def hash_refresh_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def decode_access_token(token: str) -> str:
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
    except JWTError as exc:
        raise UnauthorizedError("Token tidak valid atau kedaluwarsa") from exc

    if payload.get("type") != "access":
        raise UnauthorizedError("Jenis token tidak sesuai")
    sub = payload.get("sub")
    if not sub:
        raise UnauthorizedError("Token tidak memuat subjek")
    return str(sub)


def sign_payload(raw_body: bytes, timestamp: str) -> str:
    """HMAC-SHA256 dari `timestamp.rawBody` — kontrak PRD §9.5."""
    message = f"{timestamp}.".encode() + raw_body
    return hmac.new(
        settings.pay_webhook_secret.encode(), message, hashlib.sha256
    ).hexdigest()


def verify_webhook_signature(raw_body: bytes, timestamp: str, signature: str) -> bool:
    if signature.startswith("t="):
        parts = dict(part.split("=", 1) for part in signature.split(",") if "=" in part)
        if timestamp and timestamp != parts.get("t"):
            return False
        timestamp = parts.get("t", "")
        signature = parts.get("v1", "")
    if not timestamp or not signature:
        return False
    expected = sign_payload(raw_body, timestamp)
    return hmac.compare_digest(expected, signature)
