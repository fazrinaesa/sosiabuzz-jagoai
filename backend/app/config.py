"""Konfigurasi aplikasi. Semua nilai dibaca dari environment."""
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "JagoBuzz API"
    env: str = "development"
    api_prefix: str = "/api/v1"

    # SQLite secara default agar backend bisa dijalankan tanpa Postgres.
    # Ganti ke postgresql+asyncpg://... di production.
    database_url: str = "sqlite+aiosqlite:///./jagobuzz.db"

    jwt_secret: str = "dev-secret-ganti-di-production"
    jwt_algorithm: str = "HS256"
    access_token_minutes: int = 60
    refresh_token_days: int = 7

    # JagoAI Pay
    pay_base_url: str = "https://pay.jagoai.dev"
    pay_api_key: str = ""
    pay_mock_mode: bool = False
    pay_webhook_secret: str = "dev-webhook-secret"
    pay_webhook_tolerance_seconds: int = 300

    # Penyimpanan media CDNKroombox (server-side).
    kroombox_api_key: str = ""
    kroombox_cdn_url: str = "https://api-cdn.kroombox.com"
    kroombox_auth_header: str = ""
    kroombox_auth_prefix: str = ""

    # Google OAuth
    # Kosong = login Google nonaktif. Isi Client ID + Secret untuk mengaktifkan.
    google_client_id: str = ""
    google_client_secret: str = ""
    google_oauth_redirect_url: str = "http://localhost:5173/masuk"

    service_fee_rate: float = 0.05
    min_donation_amount: int = 10_000
    min_payout_amount: int = 5_000
    payout_fee: int = 900

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    @property
    def cors_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
