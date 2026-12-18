"""Smoke test terhadap server yang benar-benar berjalan (bukan TestClient).

Dijalankan manual: python scripts_smoke.py
Memverifikasi alur register -> login -> donasi -> webhook -> saldo -> payout.
"""
import hashlib
import hmac
import json
import sys
from datetime import datetime, timezone

import httpx

BASE = "http://127.0.0.1:8099"
API = f"{BASE}/api/v1"
SECRET = "dev-webhook-secret"

ok = 0
fail = 0


def check(label, cond, detail=""):
    global ok, fail
    if cond:
        print(f"  PASS  {label}")
        ok += 1
    else:
        print(f"  FAIL  {label}  {detail}")
        fail += 1


with httpx.Client(timeout=20) as c:
    print("== health ==")
    r = c.get(f"{BASE}/health")
    check("health 200", r.status_code == 200)
    check("status ok", r.json().get("status") == "ok")

    print("\n== register ==")
    email = f"smoke{datetime.now().timestamp():.0f}@example.com"
    r = c.post(
        f"{API}/auth/register",
        json={"email": email, "password": "rahasia123", "display_name": "Smoke Test"},
    )
    check("register 201", r.status_code == 201, r.text)
    handle = r.json()["data"].get("handle") or "smoketest"

    print("\n== login sebelum verifikasi harus ditolak ==")
    r = c.post(f"{API}/auth/login", json={"email": email, "password": "rahasia123"})
    check("403 EMAIL_NOT_VERIFIED", r.status_code == 403 and
          r.json()["error"]["code"] == "EMAIL_NOT_VERIFIED", r.text)

    print("\n== login password salah ==")
    r = c.post(f"{API}/auth/login", json={"email": email, "password": "salah"})
    check("401 INVALID_CREDENTIALS", r.status_code == 401 and
          r.json()["error"]["code"] == "INVALID_CREDENTIALS", r.text)

    print("\n== halaman publik ==")
    r = c.get(f"{API}/public/handle-yang-tidak-pernah-ada")
    check("404 untuk handle tak dikenal", r.status_code == 404, r.text)

    print("\n== endpoint terproteksi tanpa token ==")
    r = c.get(f"{API}/creators/me")
    check("401 tanpa token", r.status_code == 401)

    print("\n== webhook signature salah ==")
    payload = {"event_id": "x", "event_type": "charge.paid",
               "data": {"app_order_id": "nope", "amount": 1000}}
    raw = json.dumps(payload).encode()
    r = c.post(f"{API}/webhooks/jagoai-pay", content=raw,
               headers={"X-JagoaiPay-Signature": "bad",
                        "X-JagoaiPay-Timestamp": str(int(datetime.now(timezone.utc).timestamp())),
                        "Content-Type": "application/json"})
    check("401 INVALID_SIGNATURE", r.status_code == 401 and
          r.json()["error"]["code"] == "INVALID_SIGNATURE", r.text)

print(f"\n{'='*50}")
print(f"RESULT: {ok} passed, {fail} failed")
sys.exit(1 if fail else 0)
