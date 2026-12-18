"""Lokasi penyimpanan file unggahan.

Disimpan di `backend/uploads/` dan disajikan lewat `/uploads` (StaticFiles).
URL di database adalah path relatif (`/uploads/...`) supaya host bisa
berganti tanpa memigrasi data.
"""
from pathlib import Path

UPLOAD_DIR = Path(__file__).resolve().parent.parent / "uploads"
UPLOAD_URL_PREFIX = "/uploads"
