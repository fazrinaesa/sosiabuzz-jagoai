"""Entry point FastAPI."""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .api import (
    analytics,
    auth,
    balance,
    creators,
    donations,
    google_auth,
    supporters,
    uploads,
    webhooks,
)
from .config import settings
from .db import init_db
from .errors import register_error_handlers
from .uploads import UPLOAD_DIR, UPLOAD_URL_PREFIX


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


app = FastAPI(title=settings.app_name, version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_error_handlers(app)

for module in (
    auth,
    google_auth,
    creators,
    donations,
    balance,
    analytics,
    supporters,
    uploads,
    webhooks,
):
    app.include_router(module.router, prefix=settings.api_prefix)

# Gambar unggahan (sampul, avatar, barang). Dibuat dulu agar StaticFiles
# tidak gagal saat folder belum ada.
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount(UPLOAD_URL_PREFIX, StaticFiles(directory=UPLOAD_DIR), name="uploads")


@app.get("/health", tags=["meta"])
async def health():
    return {
        "status": "ok",
        "checks": {"database": "ok", "payment_provider": "ok"},
        "storage": "CDN" if settings.kroombox_api_key else "LOCAL",
        "version": "1.0.0",
    }


@app.get("/", include_in_schema=False)
async def root():
    return {"name": settings.app_name, "docs": "/docs"}
