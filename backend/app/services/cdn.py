"""Server-side upload ke CDNKroombox. Kunci tidak pernah dikirim ke browser."""
import asyncio
import json
import re
from urllib.parse import urljoin, urlparse

import httpx

from ..config import settings


def _item(payload: dict) -> dict:
    value = payload
    for key in ("data", "file", "asset"):
        if isinstance(value, dict) and isinstance(value.get(key), dict):
            value = value[key]
    return value if isinstance(value, dict) else {}


def _asset_id(payload: dict) -> str | None:
    item = _item(payload)
    direct = next((item.get(k) for k in ("id", "fileId", "file_id", "trackingId", "tracking_id") if item.get(k)), None)
    if direct:
        return str(direct)
    tracking = item.get("statusUrl") or item.get("trackingUrl") or item.get("sseUrl") or ""
    match = re.search(r"/status/([^/?]+)", tracking)
    return match.group(1) if match else None


def _asset_url(payload: dict) -> str | None:
    item = _item(payload)
    url = next((item.get(k) for k in ("deliveryUrl", "delivery_url", "publicUrl", "public_url", "finalUrl", "cdnUrl", "viewUrl", "fileUrl", "url", "signedUrl", "signed_url") if item.get(k)), None)
    return url if url and "/api/bridge/status/" not in str(url) else None


def _auth_headers() -> list[dict[str, str]]:
    key = settings.kroombox_api_key
    if settings.kroombox_auth_header:
        return [{settings.kroombox_auth_header: f"{settings.kroombox_auth_prefix}{key}"}]
    return [{"x-api-key": key}]


async def _request(client: httpx.AsyncClient, method: str, path: str, **kwargs) -> httpx.Response:
    response = None
    for headers in _auth_headers():
        response = await client.request(method, path, headers=headers, **kwargs)
        if response.status_code not in (401, 403):
            break
    return response


async def _wait_for_ready(client: httpx.AsyncClient, tracking: str) -> str | None:
    origin = str(client.base_url).rstrip("/")
    url = urljoin(f"{origin}/", tracking)
    if urlparse(url).netloc != urlparse(origin).netloc:
        raise RuntimeError("URL pelacakan CDN tidak valid")
    async with client.stream("GET", url, headers={**_auth_headers()[0], "Accept": "text/event-stream"}) as response:
        if not response.is_success:
            return None
        event_name = ""
        data_lines = []
        async for line in response.aiter_lines():
            if line.startswith("event:"):
                event_name = line[6:].strip()
            elif line.startswith("data:"):
                data_lines.append(line[5:].strip())
            elif not line.strip():
                try:
                    data = json.loads("\n".join(data_lines))
                except json.JSONDecodeError:
                    data = {}
                if not isinstance(data, dict):
                    data = {}
                state = str(event_name or data.get("status") or data.get("state") or "").lower()
                if state == "failed":
                    raise RuntimeError("CDN gagal memproses aset")
                if state == "ready":
                    return _asset_url(data)
                event_name = ""
                data_lines = []
    return None


async def upload_to_cdn(data: bytes, mime: str, name: str) -> dict:
    if not settings.kroombox_api_key:
        raise RuntimeError("KROOMBOX_API_KEY belum diatur di backend")
    async with httpx.AsyncClient(base_url=settings.kroombox_cdn_url.rstrip("/"), timeout=30) as client:
        response = await _request(client, "POST", "/api/bridge/upload", files={"file": (name, data, mime)})
        if not response.is_success:
            raise RuntimeError(f"CDN menolak unggahan (HTTP {response.status_code})")
        result = response.json()
        asset_id = _asset_id(result)
        if not asset_id:
            raise RuntimeError("CDN tidak mengembalikan ID aset")
        initial_state = str(_item(result).get("status", "")).lower()
        url = None if initial_state in ("uploading", "processing", "pending") else _asset_url(result)
        if not url:
            tracking = _item(result).get("tracking") or _item(result).get("statusUrl") or f"/api/bridge/status/{asset_id}"
            try:
                url = await _wait_for_ready(client, tracking)
            except httpx.HTTPError:
                pass
        for _ in range(60):
            if url:
                break
            await asyncio.sleep(2)
            metadata = await _request(client, "GET", f"/api/bridge/files/{asset_id}?sign=1")
            if metadata.status_code == 404:
                continue
            if not metadata.is_success:
                raise RuntimeError(f"CDN gagal membaca aset (HTTP {metadata.status_code})")
            item = metadata.json()
            state = str(_item(item).get("status", "")).lower()
            if state == "failed":
                raise RuntimeError("CDN gagal memproses aset")
            if state not in ("uploading", "processing", "pending"):
                url = _asset_url(item)
        if not url:
            raise RuntimeError("CDN belum menyelesaikan unggahan")
        return {"assetId": asset_id, "url": urljoin(f"{settings.kroombox_cdn_url.rstrip('/')}/", url), "mime": mime, "size": len(data)}
