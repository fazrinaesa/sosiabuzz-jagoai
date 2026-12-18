"""Koneksi database async + dependency session."""
from collections.abc import AsyncIterator

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from .config import settings
from .models import Base

engine = create_async_engine(settings.database_url, echo=False, future=True)
SessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

# Kolom yang ditambahkan setelah DB pertama kali dibuat. `create_all` hanya
# membuat tabel baru — kolom baru pada tabel lama harus lewat ALTER TABLE.
# Sengaja sederhana (bukan Alembic) karena prototipe ini memakai SQLite.
_ADDED_COLUMNS = {
    "refresh_tokens": {"session_id": "VARCHAR(36)"},
    "donations": {"media_url": "TEXT", "media_type": "VARCHAR(50)", "last_payment_check_at": "DATETIME"},
    "creator_settings": {
        "overlay_animation": "VARCHAR(20) DEFAULT 'slide'",
        "overlay_sound": "VARCHAR(20) DEFAULT 'bell'",
        "overlay_background_color": "VARCHAR(20) DEFAULT '#14213d'",
        "overlay_background_url": "TEXT",
        "page_cover_url": "TEXT",
        "page_cover_color": "VARCHAR(20) DEFAULT '#2f5bb7'",
        "page_support_button_text": "VARCHAR(50) DEFAULT 'Dukung sekarang'",
        "page_message": "TEXT",
        "page_thankyou_message": "TEXT",
        "page_show_goal": "BOOLEAN DEFAULT 1",
        "page_show_quick_amounts": "BOOLEAN DEFAULT 1",
        "page_show_trust_badges": "BOOLEAN DEFAULT 1",
        "page_custom_enabled": "BOOLEAN DEFAULT 0",
        "page_custom_button_text": "VARCHAR(50) DEFAULT 'Traktir Kopi'",
        "page_custom_item_name": "VARCHAR(50) DEFAULT 'Kopi'",
        "page_custom_item_image": "TEXT",
        "page_custom_item_price": "INTEGER DEFAULT 10000",
        "page_supporter_goal": "BOOLEAN DEFAULT 0",
        "page_supporter_goal_title": "VARCHAR(150)",
        "page_supporter_goal_target": "INTEGER DEFAULT 0",
        "page_supporter_goal_desc": "TEXT",
    },
}


async def _ensure_columns(conn) -> None:
    for table, columns in _ADDED_COLUMNS.items():
        rows = await conn.execute(text(f"PRAGMA table_info({table})"))
        existing = {r[1] for r in rows.fetchall()}
        if not existing:
            continue  # tabel belum ada — create_all yang urus
        for name, ddl in columns.items():
            if name not in existing:
                await conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {name} {ddl}"))


async def init_db() -> None:
    """Buat tabel jika belum ada. Di production gunakan Alembic."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        if engine.dialect.name == "sqlite":
            await _ensure_columns(conn)


async def get_session() -> AsyncIterator[AsyncSession]:
    async with SessionLocal() as session:
        yield session
