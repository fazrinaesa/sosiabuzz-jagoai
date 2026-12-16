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
    "creator_settings": {
        "page_cover_url": "TEXT",
        "page_cover_preset": "VARCHAR(30) DEFAULT 'jago'",
        "page_theme_color": "VARCHAR(20) DEFAULT 'jago'",
        "page_tagline": "VARCHAR(120)",
        "page_support_button_text": "VARCHAR(50) DEFAULT 'Dukung sekarang'",
        "page_tip_button_text": "VARCHAR(50) DEFAULT 'Traktir kopi'",
        "page_message": "TEXT",
        "page_show_goal": "BOOLEAN DEFAULT 1",
        "page_show_quick_amounts": "BOOLEAN DEFAULT 1",
        "page_show_trust_badges": "BOOLEAN DEFAULT 1",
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
        await _ensure_columns(conn)


async def get_session() -> AsyncIterator[AsyncSession]:
    async with SessionLocal() as session:
        yield session
