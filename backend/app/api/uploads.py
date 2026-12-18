"""Unggah gambar halaman dan media pendukung.

Aturan mengikuti SociaBuzz:
- hanya JPG / JPEG / PNG (dicek dari magic bytes, bukan hanya ekstensi)
- gambar ditata di browser sebelum dikirim, tanpa batas dimensi minimum
- batas pemrosesan server 20 MB
- gambar dinormalisasi ke PNG/JPEG lalu disimpan dengan nama acak

File disimpan di `uploads/` dan disajikan lewat StaticFiles di `/uploads`.
"""
import io
import secrets
import httpx

from fastapi import APIRouter, File, Form, Request, UploadFile
from PIL import Image, UnidentifiedImageError

from ..deps import CurrentCreator
from ..config import settings
from ..errors import UpstreamError, ValidationError
from ..services.cdn import upload_to_cdn
from ..uploads import UPLOAD_DIR, UPLOAD_URL_PREFIX

router = APIRouter(tags=["uploads"])

MAX_BYTES = 20 * 1024 * 1024
ALLOWED_FORMATS = {"JPEG", "PNG"}
ALLOWED_MIME = {"image/jpeg", "image/png"}

# Jenis gambar yang dapat disimpan untuk tampilan kreator.
RULES = {"cover", "avatar", "item", "overlay"}


def _fail(message: str) -> None:
    raise ValidationError(message, code="INVALID_IMAGE")


def _validate(kind: str, raw: bytes) -> tuple[bytes, str]:
    """Kembalikan (bytes, ekstensi) atau lempar ValidationError."""
    if len(raw) > MAX_BYTES:
        _fail("File terlalu besar untuk diproses")

    try:
        img = Image.open(io.BytesIO(raw))
        img.load()  # paksa decode — file rusak akan gagal di sini
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        _fail("Hanya format: JPG, JPEG, PNG")

    if img.format not in ALLOWED_FORMATS:
        _fail("Hanya format: JPG, JPEG, PNG")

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
    request: Request,
    creator: CurrentCreator,
    file: UploadFile = File(...),
    kind: str = Form("cover"),
):
    """Unggah gambar untuk tampilan halaman publik.

    `kind`: cover | avatar | item | overlay.
    """
    if kind not in RULES:
        raise ValidationError("kind harus cover, avatar, atau item", code="VALIDATION_ERROR")

    if file.content_type not in ALLOWED_MIME:
        _fail("Hanya format: JPG, JPEG, PNG")

    raw = await file.read(MAX_BYTES + 1)
    data, ext = _validate(kind, raw)

    if settings.kroombox_api_key:
        try:
            asset = await upload_to_cdn(data, f"image/{'jpeg' if ext == 'jpg' else 'png'}", f"{kind}-{creator.id[:8]}.{ext}")
        except (RuntimeError, httpx.HTTPError) as exc:
            raise UpstreamError(str(exc) if isinstance(exc, RuntimeError) else "CDN tidak dapat dihubungi") from exc
        return {"data": {**asset, "kind": kind, "storage": "cdn"}}
    if settings.env == "production":
        raise UpstreamError("KROOMBOX_API_KEY belum diatur di backend")

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    name = f"{kind}-{creator.id[:8]}-{secrets.token_hex(6)}.{ext}"
    (UPLOAD_DIR / name).write_bytes(data)

    return {
        "data": {
            "url": f"{str(request.base_url).rstrip('/')}{UPLOAD_URL_PREFIX}/{name}",
            "kind": kind,
            "size": len(data),
            "storage": "local",
        }
    }


@router.post("/uploads/media", response_model=dict)
async def upload_donor_media(request: Request, file: UploadFile = File(...)):
    """Media pendukung untuk alert, tanpa sesi kreator."""
    raw = await file.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        _fail("Media terlalu besar untuk diproses")
    mime = file.content_type or ""
    if mime == "image/jpeg" and raw[:3] == b"\xff\xd8\xff":
        ext = "jpg"
    elif mime == "image/png" and raw[:8] == b"\x89PNG\r\n\x1a\n":
        ext = "png"
    elif mime == "image/gif" and raw[:6] in (b"GIF87a", b"GIF89a"):
        ext = "gif"
    elif mime == "video/mp4" and raw[4:8] == b"ftyp":
        ext = "mp4"
    elif mime == "video/webm" and raw[:4] == b"\x1aE\xdf\xa3":
        ext = "webm"
    else:
        _fail("Gunakan JPG, PNG, GIF, MP4, atau WebM")
    if settings.kroombox_api_key:
        try:
            asset = await upload_to_cdn(raw, mime, f"donor-{secrets.token_hex(8)}.{ext}")
        except (RuntimeError, httpx.HTTPError) as exc:
            raise UpstreamError(str(exc) if isinstance(exc, RuntimeError) else "CDN tidak dapat dihubungi") from exc
        return {"data": {**asset, "storage": "cdn"}}
    if settings.env == "production":
        raise UpstreamError("KROOMBOX_API_KEY belum diatur di backend")
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    name = f"donor-{secrets.token_hex(16)}.{ext}"
    (UPLOAD_DIR / name).write_bytes(raw)
    return {"data": {"url": f"{str(request.base_url).rstrip('/')}{UPLOAD_URL_PREFIX}/{name}", "mime": mime, "storage": "local"}}
