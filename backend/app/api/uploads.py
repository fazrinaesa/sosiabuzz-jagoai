"""Unggah gambar (sampul, avatar, gambar barang) dengan validasi ketat.

Aturan mengikuti SociaBuzz:
- hanya JPG / JPEG / PNG (dicek dari magic bytes, bukan hanya ekstensi)
- batas ukuran file (default 1 MB)
- batas dimensi minimum (per jenis) dan rasio untuk sampul
- gambar dinormalisasi ke PNG/JPEG lalu disimpan dengan nama acak

File disimpan di `uploads/` dan disajikan lewat StaticFiles di `/uploads`.
"""
import io
import secrets

from fastapi import APIRouter, File, Form, UploadFile
from PIL import Image, UnidentifiedImageError

from ..deps import CurrentCreator
from ..errors import ValidationError
from ..uploads import UPLOAD_DIR, UPLOAD_URL_PREFIX

router = APIRouter(tags=["uploads"])

MAX_BYTES = 1024 * 1024  # 1 MB
ALLOWED_FORMATS = {"JPEG", "PNG"}
ALLOWED_MIME = {"image/jpeg", "image/png"}

# Aturan per jenis: (min_lebar, min_tinggi, rasio_wajib | None, toleransi_rasio)
RULES = {
    "cover": (1000, 285, 14 / 4, 0.25),
    "avatar": (320, 320, None, None),
    "item": (100, 100, None, None),
}


def _fail(message: str) -> None:
    raise ValidationError(message, code="INVALID_IMAGE")


def _validate(kind: str, raw: bytes) -> tuple[bytes, str]:
    """Kembalikan (bytes, ekstensi) atau lempar ValidationError."""
    if len(raw) > MAX_BYTES:
        _fail("Ukuran file maksimum 1MB")

    try:
        img = Image.open(io.BytesIO(raw))
        img.load()  # paksa decode — file rusak akan gagal di sini
    except (UnidentifiedImageError, OSError):
        _fail("Hanya format: JPG, JPEG, PNG")

    if img.format not in ALLOWED_FORMATS:
        _fail("Hanya format: JPG, JPEG, PNG")

    min_w, min_h, ratio, tol = RULES[kind]
    w, h = img.size
    if w < min_w or h < min_h:
        _fail(f"Ukuran gambar minimum: {min_w}x{min_h}px (gambar ini {w}x{h}px)")

    if ratio is not None:
        actual = w / h if h else 0
        if abs(actual - ratio) > ratio * tol:
            _fail(
                f"Rasio gambar yang disarankan {14} : {4} (lebar : tinggi). "
                f"Gambar ini {w}x{h}px (rasio {actual:.2f})."
            )

    # Simpan ulang sebagai PNG/JPEG asli — membuang metadata & mencegah
    # polyglot (file gambar yang juga berisi HTML/JS).
    out = io.BytesIO()
    if img.format == "PNG":
        img.save(out, format="PNG", optimize=True)
        ext = "png"
    else:
        img.convert("RGB").save(out, format="JPEG", quality=88, optimize=True)
        ext = "jpg"

    return out.getvalue(), ext


@router.post("/uploads/image", response_model=dict)
async def upload_image(
    creator: CurrentCreator,
    file: UploadFile = File(...),
    kind: str = Form("cover"),
):
    """Unggah gambar untuk tampilan halaman publik.

    `kind`: cover | avatar | item — menentukan aturan dimensi minimum.
    """
    if kind not in RULES:
        raise ValidationError("kind harus cover, avatar, atau item", code="VALIDATION_ERROR")

    if file.content_type not in ALLOWED_MIME:
        _fail("Hanya format: JPG, JPEG, PNG")

    raw = await file.read()
    data, ext = _validate(kind, raw)

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    name = f"{kind}-{creator.id[:8]}-{secrets.token_hex(6)}.{ext}"
    (UPLOAD_DIR / name).write_bytes(data)

    return {
        "data": {
            "url": f"{UPLOAD_URL_PREFIX}/{name}",
            "kind": kind,
            "size": len(data),
        }
    }
