"""Test integrasi alur kritis: auth → donasi → webhook → saldo.

Memakai database SQLite sementara dan TestClient, jadi alur sungguhan
dijalankan — bukan mock.
"""
import hashlib
import hmac
import json
from datetime import datetime, timezone

import pytest

# Env (DATABASE_URL dsb.) sudah disiapkan di conftest.py sebelum modul ini.
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402

API = "/api/v1"


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture(scope="module")
def creator(client):
    """Daftar, verifikasi email, login. Return (token, handle)."""
    email = "dimas@example.com"
    r = client.post(
        f"{API}/auth/register",
        json={"email": email, "password": "rahasia123", "display_name": "Dimas Gaming"},
    )
    assert r.status_code == 201, r.text

    login = client.post(f"{API}/auth/login", json={"email": email, "password": "rahasia123"})
    # Email belum diverifikasi -> harus ditolak (F-01)
    assert login.status_code == 403
    assert login.json()["error"]["code"] == "EMAIL_NOT_VERIFIED"

    # Verifikasi butuh token, jadi terbitkan lewat jalur internal test:
    # login gagal, maka kita verifikasi langsung di DB via endpoint verify
    # setelah memaksa verifikasi memakai sesi DB.
    import asyncio

    from sqlalchemy import select

    from app.db import SessionLocal
    from app.models import Creator

    async def _verify():
        async with SessionLocal() as s:
            c = await s.scalar(select(Creator).where(Creator.email == email))
            c.email_verified_at = datetime.now(timezone.utc)
            await s.commit()
            return c.handle

    handle = asyncio.run(_verify())

    login = client.post(f"{API}/auth/login", json={"email": email, "password": "rahasia123"})
    assert login.status_code == 200, login.text
    data = login.json()["data"]
    return data["access_token"], handle


def _auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def _sign(raw: bytes, ts: str) -> str:
    return hmac.new(b"test-secret", f"{ts}.".encode() + raw, hashlib.sha256).hexdigest()


def test_gateway_webhook_format_updates_donation_history(client, creator):
    token, handle = creator
    order_id = "ord_gateway_format_1"
    made = client.post(f"{API}/donations", json={
        "handle": handle, "amount": 100_000, "supporter_name": "Rani",
        "media_url": "https://cdn.example.test/rani.gif", "media_type": "image/gif",
    }, headers={"X-Idempotency-Key": order_id})
    assert made.status_code == 201, made.text
    charge = made.json()["data"]
    payload = {"eventId": "evt_gateway_format_1", "event": "charge.paid", "data": {
        "payId": charge["pay_id"], "status": "PAID", "amount": charge["total_paid"],
        "metadata": {"orderId": order_id},
    }}
    raw = json.dumps(payload).encode()
    ts = str(int(datetime.now(timezone.utc).timestamp()))
    result = client.post(f"{API}/webhooks/jagoai-pay", content=raw, headers={
        "X-JagoaiPay-Signature": f"t={ts},v1={_sign(raw, ts)}",
    })
    assert result.status_code == 200, result.text
    history = client.get(f"{API}/donations", headers=_auth(token)).json()["data"]
    row = next(item for item in history if item["id"] == charge["donation_id"])
    assert row["status"] == "verified"
    assert row["media_url"] == "https://cdn.example.test/rani.gif"


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_me_requires_token(client):
    r = client.get(f"{API}/creators/me")
    assert r.status_code == 401


def test_me_with_token(client, creator):
    token, handle = creator
    r = client.get(f"{API}/creators/me", headers=_auth(token))
    assert r.status_code == 200
    body = r.json()["data"]
    assert body["handle"] == handle
    assert body["settings"]["min_donation_amount"] == 10_000


def test_public_page_not_found(client):
    r = client.get(f"{API}/public/tidak-ada")
    assert r.status_code == 404
    assert r.json()["error"]["code"] == "CREATOR_NOT_FOUND"


def test_donation_below_minimum_rejected(client, creator):
    _, handle = creator
    r = client.post(
        f"{API}/donations",
        json={"handle": handle, "amount": 5_000, "supporter_name": "Budi"},
    )
    assert r.status_code == 422
    assert r.json()["error"]["code"] == "AMOUNT_BELOW_MINIMUM"


def test_full_donation_to_balance_flow(client, creator):
    """Alur paling penting: buat tagihan → webhook → saldo bertambah."""
    token, handle = creator

    r = client.post(
        f"{API}/donations",
        json={
            "handle": handle,
            "amount": 100_000,
            "supporter_name": "Budi",
            "message": "Semangat!",
        },
        headers={"X-Idempotency-Key": "ord_flow_1"},
    )
    assert r.status_code == 201, r.text
    created = r.json()["data"]
    assert created["status"] == "pending"
    assert created["total_paid"] == 100_000
    assert created["fee_breakdown"]["service_fee"] == 5_000

    # Saldo masih 0 sebelum webhook.
    bal = client.get(f"{API}/balance", headers=_auth(token)).json()["data"]
    assert bal["available"] == 0

    # Webhook charge.paid
    payload = {
        "event_id": "evt_1",
        "event_type": "charge.paid",
        "data": {"app_order_id": "ord_flow_1", "amount": 100_000},
    }
    raw = json.dumps(payload).encode()
    ts = str(int(datetime.now(timezone.utc).timestamp()))
    r = client.post(
        f"{API}/webhooks/jagoai-pay",
        content=raw,
        headers={
            "X-JagoaiPay-Signature": _sign(raw, ts),
            "X-JagoaiPay-Timestamp": ts,
            "Content-Type": "application/json",
        },
    )
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "verified"

    # Saldo = 100.000 - 5% = 95.000
    bal = client.get(f"{API}/balance", headers=_auth(token)).json()["data"]
    assert bal["earned"] == 95_000
    assert bal["available"] == 95_000

    # Status donasi jadi verified
    st = client.get(f"{API}/donations/{created['donation_id']}/status").json()["data"]
    assert st["status"] == "verified"


def test_webhook_bad_signature_rejected(client, creator):
    _, handle = creator
    client.post(
        f"{API}/donations",
        json={"handle": handle, "amount": 20_000, "supporter_name": "Sari"},
        headers={"X-Idempotency-Key": "ord_sig"},
    )
    payload = {
        "event_id": "evt_bad",
        "event_type": "charge.paid",
        "data": {"app_order_id": "ord_sig", "amount": 20_000},
    }
    raw = json.dumps(payload).encode()
    r = client.post(
        f"{API}/webhooks/jagoai-pay",
        content=raw,
        headers={
            "X-JagoaiPay-Signature": "deadbeef",
            "X-JagoaiPay-Timestamp": str(int(datetime.now(timezone.utc).timestamp())),
            "Content-Type": "application/json",
        },
    )
    assert r.status_code == 401
    assert r.json()["error"]["code"] == "INVALID_SIGNATURE"


def test_webhook_idempotent(client, creator):
    """Event yang sama dua kali tidak boleh menambah saldo dua kali."""
    token, handle = creator

    client.post(
        f"{API}/donations",
        json={"handle": handle, "amount": 50_000, "supporter_name": "Dewi"},
        headers={"X-Idempotency-Key": "ord_idem"},
    )

    payload = {
        "event_id": "evt_idem",
        "event_type": "charge.paid",
        "data": {"app_order_id": "ord_idem", "amount": 50_000},
    }
    raw = json.dumps(payload).encode()
    ts = str(int(datetime.now(timezone.utc).timestamp()))
    headers = {
        "X-JagoaiPay-Signature": _sign(raw, ts),
        "X-JagoaiPay-Timestamp": ts,
        "Content-Type": "application/json",
    }

    before = client.get(f"{API}/balance", headers=_auth(token)).json()["data"]["earned"]
    client.post(f"{API}/webhooks/jagoai-pay", content=raw, headers=headers)
    mid = client.get(f"{API}/balance", headers=_auth(token)).json()["data"]["earned"]

    r2 = client.post(f"{API}/webhooks/jagoai-pay", content=raw, headers=headers)
    assert r2.json().get("duplicate") is True

    after = client.get(f"{API}/balance", headers=_auth(token)).json()["data"]["earned"]
    assert mid > before
    assert after == mid, "webhook duplikat menambah saldo lagi"


def test_webhook_amount_mismatch_goes_to_review(client, creator):
    token, handle = creator
    client.post(
        f"{API}/donations",
        json={"handle": handle, "amount": 30_000, "supporter_name": "Yoga"},
        headers={"X-Idempotency-Key": "ord_mismatch"},
    )
    payload = {
        "event_id": "evt_mismatch",
        "event_type": "charge.paid",
        "data": {"app_order_id": "ord_mismatch", "amount": 10_000},  # kurang
    }
    raw = json.dumps(payload).encode()
    ts = str(int(datetime.now(timezone.utc).timestamp()))
    r = client.post(
        f"{API}/webhooks/jagoai-pay",
        content=raw,
        headers={
            "X-JagoaiPay-Signature": _sign(raw, ts),
            "X-JagoaiPay-Timestamp": ts,
            "Content-Type": "application/json",
        },
    )
    assert r.json()["status"] == "review"


def test_payout_below_minimum(client, creator):
    token, _ = creator
    r = client.post(
        f"{API}/payouts",
        json={"payout_account_id": "x", "amount": 1_000, "otp_code": "123456"},
        headers=_auth(token),
    )
    assert r.status_code == 422
    assert r.json()["error"]["code"] == "BELOW_MINIMUM_PAYOUT"


def test_payout_flow_and_balance_deduction(client, creator):
    token, _ = creator

    acc = client.post(
        f"{API}/payout-accounts",
        json={
            "account_type": "bank",
            "bank_code": "BCA",
            "account_number": "882044719902",
            "account_name": "Dimas Pratama",
        },
        headers=_auth(token),
    )
    assert acc.status_code == 201
    acc_id = acc.json()["data"]["id"]

    before = client.get(f"{API}/balance", headers=_auth(token)).json()["data"]
    assert before["available"] >= 50_000

    r = client.post(
        f"{API}/payouts",
        json={"payout_account_id": acc_id, "amount": 50_000, "otp_code": "123456"},
        headers=_auth(token),
    )
    assert r.status_code == 201, r.text
    assert r.json()["data"]["net_amount"] == 50_000 - 900

    after = client.get(f"{API}/balance", headers=_auth(token)).json()["data"]
    assert after["available"] == before["available"] - 50_000


def test_payout_insufficient_balance(client, creator):
    token, _ = creator
    accounts = client.get(f"{API}/payout-accounts", headers=_auth(token)).json()["data"]
    r = client.post(
        f"{API}/payouts",
        json={"payout_account_id": accounts[0]["id"], "amount": 99_000_000, "otp_code": "123456"},
        headers=_auth(token),
    )
    assert r.status_code == 422
    assert r.json()["error"]["code"] == "INSUFFICIENT_BALANCE"


def test_public_page_shows_totals(client, creator):
    _, handle = creator
    body = client.get(f"{API}/public/{handle}").json()["data"]
    assert body["total_collected"] > 0
    assert body["supporter_count"] >= 1
    assert len(body["top_supporters"]) >= 1


def test_analytics_summary(client, creator):
    token, _ = creator
    body = client.get(f"{API}/analytics/summary", headers=_auth(token)).json()["data"]
    # Hanya transaksi terverifikasi yang dihitung: flow(100rb) + idempotent(50rb).
    # Mismatch masuk review, jadi tidak termasuk.
    assert body["total_transactions"] >= 2
    assert body["total_earnings"] == 150_000
    assert body["average_transaction"] > 0
    assert len(body["by_hour"]) == 24


def test_donation_history_pagination(client, creator):
    token, _ = creator
    body = client.get(f"{API}/donations?per_page=2", headers=_auth(token)).json()
    assert len(body["data"]) == 2
    assert body["meta"]["total"] >= 4


def test_message_toggle_and_reply(client, creator):
    token, _ = creator
    rows = client.get(f"{API}/donations?status=verified", headers=_auth(token)).json()["data"]
    target = next(d for d in rows if d["message"])

    r = client.patch(
        f"{API}/donations/{target['id']}/message",
        json={"message_visible": False},
        headers=_auth(token),
    )
    assert r.json()["data"]["message_visible"] is False

    r = client.post(
        f"{API}/donations/{target['id']}/reply",
        json={"reply": "Makasih ya!"},
        headers=_auth(token),
    )
    assert r.status_code == 200


def test_overlay_tokens_created(client, creator):
    token, _ = creator
    rows = client.get(f"{API}/overlay-tokens", headers=_auth(token)).json()["data"]
    kinds = {r["kind"] for r in rows}
    assert {"alert", "goal", "top10", "recent", "qr"} == kinds
    assert all(len(r["token"]) > 20 for r in rows)


def test_block_supporter_roundtrip(client, creator):
    """Blokir lalu buka blokir — status ikut di daftar pendukung."""
    token, _ = creator
    rows = client.get(f"{API}/supporters", headers=_auth(token)).json()["data"]
    target = next(r for r in rows if not r["is_anonymous"])
    assert target["is_blocked"] is False

    r = client.post(f"{API}/supporters/block", json={"name": target["name"]}, headers=_auth(token))
    assert r.status_code == 200
    assert r.json()["data"]["is_blocked"] is True

    rows = client.get(f"{API}/supporters", headers=_auth(token)).json()["data"]
    assert next(r for r in rows if r["name"] == target["name"])["is_blocked"] is True

    r = client.delete(
        f"{API}/supporters/block", params={"name": target["name"]}, headers=_auth(token)
    )
    assert r.json()["data"]["is_blocked"] is False

    rows = client.get(f"{API}/supporters", headers=_auth(token)).json()["data"]
    assert next(r for r in rows if r["name"] == target["name"])["is_blocked"] is False


def test_anonymous_supporter_cannot_be_blocked(client, creator):
    token, _ = creator
    r = client.post(f"{API}/supporters/block", json={"name": "Anonim"}, headers=_auth(token))
    assert r.status_code == 422
    assert r.json()["error"]["code"] == "ANONYMOUS_CANNOT_BLOCK"


def test_goal_upsert_and_read(client, creator):
    """PATCH /goals membuat target aktif; GET /goals mengembalikannya."""
    token, _ = creator
    assert client.get(f"{API}/goals", headers=_auth(token)).json()["data"] == []

    r = client.patch(
        f"{API}/goals",
        json={"title": "Upgrade GPU", "target_amount": 15_000_000},
        headers=_auth(token),
    )
    assert r.status_code == 200
    assert r.json()["data"]["target_amount"] == 15_000_000

    rows = client.get(f"{API}/goals", headers=_auth(token)).json()["data"]
    assert len(rows) == 1
    assert rows[0]["title"] == "Upgrade GPU"
    # Progres dihitung dari donasi terverifikasi, bukan dari input klien.
    assert rows[0]["current_amount"] == 150_000

    # Panggilan kedua memperbarui baris yang sama, bukan menambah.
    r = client.patch(f"{API}/goals", json={"target_amount": 20_000_000}, headers=_auth(token))
    assert r.json()["data"]["target_amount"] == 20_000_000
    rows = client.get(f"{API}/goals", headers=_auth(token)).json()["data"]
    assert len(rows) == 1
    assert rows[0]["title"] == "Upgrade GPU"


def test_email_notifications_setting_roundtrip(client, creator):
    token, _ = creator
    me = client.get(f"{API}/creators/me", headers=_auth(token)).json()["data"]
    assert me["settings"]["email_notifications"] is True

    r = client.patch(
        f"{API}/creators/me/settings",
        json={"email_notifications": False},
        headers=_auth(token),
    )
    assert r.json()["data"]["email_notifications"] is False

    me = client.get(f"{API}/creators/me", headers=_auth(token)).json()["data"]
    assert me["settings"]["email_notifications"] is False


def test_page_appearance_settings_roundtrip(client, creator):
    """Pengaturan tampilan halaman publik (PRD F-17 ala Page Settings)."""
    token, _ = creator
    me = client.get(f"{API}/creators/me", headers=_auth(token)).json()["data"]
    assert me["settings"]["page_cover_color"] == "#2f5bb7"
    assert me["settings"]["page_support_button_text"] == "Dukung sekarang"

    r = client.patch(
        f"{API}/creators/me/settings",
        json={
            "page_cover_color": "#e11d48",
            "page_support_button_text": "Dukung aku",
            "page_message": "Pesan uji",
            "page_thankyou_message": "Makasih ya!",
            "page_show_goal": False,
        },
        headers=_auth(token),
    )
    data = r.json()["data"]
    assert data["page_cover_color"] == "#e11d48"
    assert data["page_support_button_text"] == "Dukung aku"
    assert data["page_message"] == "Pesan uji"
    assert data["page_thankyou_message"] == "Makasih ya!"
    assert data["page_show_goal"] is False

    me = client.get(f"{API}/creators/me", headers=_auth(token)).json()["data"]
    assert me["settings"]["page_cover_color"] == "#e11d48"


def test_custom_button_settings_roundtrip(client, creator):
    """Tombol custom: harga per unit + nama barang + gambar."""
    token, _ = creator
    r = client.patch(
        f"{API}/creators/me/settings",
        json={
            "page_custom_enabled": True,
            "page_custom_button_text": "Traktir Kopi",
            "page_custom_item_name": "Kopi",
            "page_custom_item_image": "/uploads/item-abc.png",
            "page_custom_item_price": 10_000,
        },
        headers=_auth(token),
    )
    data = r.json()["data"]
    assert data["page_custom_enabled"] is True
    assert data["page_custom_button_text"] == "Traktir Kopi"
    assert data["page_custom_item_name"] == "Kopi"
    assert data["page_custom_item_image"] == "/uploads/item-abc.png"
    assert data["page_custom_item_price"] == 10_000


def test_supporter_goal_settings_roundtrip(client, creator):
    """Blok Jumlah Pendukung: toggle + judul + target + deskripsi."""
    token, _ = creator
    r = client.patch(
        f"{API}/creators/me/settings",
        json={
            "page_supporter_goal": True,
            "page_supporter_goal_title": "Cari 100 pendukung",
            "page_supporter_goal_target": 100,
            "page_supporter_goal_desc": "Bantu capai target!",
        },
        headers=_auth(token),
    )
    data = r.json()["data"]
    assert data["page_supporter_goal"] is True
    assert data["page_supporter_goal_title"] == "Cari 100 pendukung"
    assert data["page_supporter_goal_target"] == 100
    assert data["page_supporter_goal_desc"] == "Bantu capai target!"


def test_public_page_exposes_appearance(client, creator):
    """Halaman publik mengirim field tampilan agar TribePage bisa menghormatinya."""
    token, handle = creator
    client.patch(
        f"{API}/creators/me/settings",
        json={
            "page_cover_color": "#0f766e",
            "page_support_button_text": "Sawer aku",
            "page_message": "Terima kasih!",
            "page_show_goal": True,
            "page_show_quick_amounts": False,
            "page_custom_enabled": True,
            "page_custom_button_text": "Traktir Kopi",
            "page_custom_item_name": "Kopi",
            "page_custom_item_price": 15_000,
        },
        headers=_auth(token),
    )

    pub = client.get(f"{API}/public/{handle}").json()["data"]
    assert pub["cover_color"] == "#0f766e"
    assert pub["support_button_text"] == "Sawer aku"
    assert pub["page_message"] == "Terima kasih!"
    assert pub["show_goal"] is True
    assert pub["show_quick_amounts"] is False
    assert pub["custom_enabled"] is True
    assert pub["custom_button_text"] == "Traktir Kopi"
    assert pub["custom_item_name"] == "Kopi"
    assert pub["custom_item_price"] == 15_000


def test_public_page_hides_goal_when_toggle_off(client, creator):
    """page_show_goal=False → goal tidak dikirim ke halaman publik."""
    token, handle = creator
    client.patch(
        f"{API}/creators/me/settings",
        json={"page_show_goal": False},
        headers=_auth(token),
    )
    pub = client.get(f"{API}/public/{handle}").json()["data"]
    assert pub["goal"] is None
    assert pub["show_goal"] is False


def _png(w: int, h: int, fmt: str = "PNG") -> bytes:
    """Buat gambar uji di memori."""
    from io import BytesIO

    from PIL import Image

    buf = BytesIO()
    Image.new("RGB", (w, h), (47, 91, 183)).save(buf, format=fmt)
    return buf.getvalue()


def test_upload_cover_ok(client, creator):
    """Sampul 1400x400 (rasio 14:4) lolos."""
    token, _ = creator
    files = {"file": ("cover.png", _png(1400, 400), "image/png")}
    r = client.post(
        f"{API}/uploads/image",
        files=files,
        data={"kind": "cover"},
        headers=_auth(token),
    )
    assert r.status_code == 200, r.text
    data = r.json()["data"]
    assert data["url"].startswith("/uploads/cover-")
    assert data["kind"] == "cover"


def test_upload_rejects_wrong_format(client, creator):
    token, _ = creator
    files = {"file": ("x.gif", _png(400, 400, "GIF"), "image/gif")}
    r = client.post(
        f"{API}/uploads/image",
        files=files,
        data={"kind": "avatar"},
        headers=_auth(token),
    )
    assert r.status_code == 422


def test_upload_rejects_small_cover(client, creator):
    """Sampul di bawah 1000x285 ditolak."""
    token, _ = creator
    files = {"file": ("small.png", _png(300, 100), "image/png")}
    r = client.post(
        f"{API}/uploads/image",
        files=files,
        data={"kind": "cover"},
        headers=_auth(token),
    )
    assert r.status_code == 422


def test_upload_rejects_bad_ratio_cover(client, creator):
    """Sampul 1000x1000 lolos dimensi minimum tapi rasionya jauh dari 14:4."""
    token, _ = creator
    files = {"file": ("square.png", _png(1000, 1000), "image/png")}
    r = client.post(
        f"{API}/uploads/image",
        files=files,
        data={"kind": "cover"},
        headers=_auth(token),
    )
    assert r.status_code == 422


def test_upload_avatar_ok_and_item_ok(client, creator):
    token, _ = creator
    r1 = client.post(
        f"{API}/uploads/image",
        files={"file": ("a.jpg", _png(320, 320, "JPEG"), "image/jpeg")},
        data={"kind": "avatar"},
        headers=_auth(token),
    )
    assert r1.status_code == 200, r1.text
    r2 = client.post(
        f"{API}/uploads/image",
        files={"file": ("i.png", _png(120, 120), "image/png")},
        data={"kind": "item"},
        headers=_auth(token),
    )
    assert r2.status_code == 200, r2.text
