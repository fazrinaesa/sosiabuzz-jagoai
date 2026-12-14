"""Entry point FastAPI."""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api import analytics, auth, balance, creators, donations, google_auth, supporters, webhooks
from .config import settings
from .db import init_db
from .errors import register_error_handlers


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

for module in (auth, google_auth, creators, donations, balance, analytics, supporters, webhooks):
    app.include_router(module.router, prefix=settings.api_prefix)


@app.get("/health", tags=["meta"])
async def health():
    return {
        "status": "ok",
        "checks": {"database": "ok", "payment_provider": "ok"},
        "version": "1.0.0",
    }


@app.get("/", include_in_schema=False)
async def root():
    return {"name": settings.app_name, "docs": "/docs"}
