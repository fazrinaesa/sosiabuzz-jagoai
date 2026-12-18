"""Provider pembayaran. JagoAI Pay sebagai implementasi utama.

API key hanya hidup di server — tidak pernah dikirim ke browser (PRD §13.3).
Bila `pay_api_key` kosong, provider jatuh ke mode mock agar development tidak
tertahan menunggu kredensial.
"""
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

import httpx

from ..config import settings
from ..errors import AppError


@dataclass
class Charge:
    pay_id: str
    checkout_url: str
    status: str
    expires_at: datetime
    raw: dict


class PaymentProvider:
    async def create_charge(
        self,
        *,
        app_order_id: str,
        amount: int,
        description: str,
        customer_name: str,
        metadata: dict,
        expires_in_seconds: int = 900,
    ) -> Charge:  # pragma: no cover - antarmuka
        raise NotImplementedError

    async def get_charge(self, pay_id: str) -> dict:  # pragma: no cover
        raise NotImplementedError


class MockPaymentProvider(PaymentProvider):
    """Dipasang saat PAY_API_KEY belum tersedia.

    Status selalu PENDING — verifikasi tetap harus lewat webhook, bukan
    mengandalkan respons pembuatan tagihan.
    """

    async def create_charge(self, *, app_order_id, amount, description,
                            customer_name, metadata, expires_in_seconds=900) -> Charge:
        pay_id = f"pym_mock_{app_order_id[:12]}"
        expires = datetime.now(timezone.utc) + timedelta(seconds=expires_in_seconds)
        return Charge(
            pay_id=pay_id,
            checkout_url=f"https://pay.jagoai.dev/pay/{pay_id}",
            status="PENDING",
            expires_at=expires,
            raw={"mock": True, "appOrderId": app_order_id, "amount": amount},
        )

    async def get_charge(self, pay_id: str) -> dict:
        return {"payId": pay_id, "status": "PENDING"}


class JagoPayProvider(PaymentProvider):
    def __init__(self, base_url: str, api_key: str) -> None:
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key

    @property
    def _headers(self) -> dict:
        return {"X-JagoaiPay-Key": self.api_key, "Content-Type": "application/json"}

    async def create_charge(self, *, app_order_id, amount, description,
                            customer_name, metadata, expires_in_seconds=900) -> Charge:
        payload = {
            "appOrderId": app_order_id,
            "amount": amount,
            "channel": "auto",
            "description": description,
            "customer": {"name": customer_name},
            "metadata": metadata,
            "expiresInSeconds": expires_in_seconds,
        }
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.post(
                f"{self.base_url}/api/jagoai-pay/v1/charges",
                json=payload,
                headers=self._headers,
            )
        resp.raise_for_status()
        data = resp.json()
        return Charge(
            pay_id=data["payId"],
            checkout_url=data["checkoutUrl"],
            status=data.get("status", "PENDING"),
            expires_at=datetime.fromisoformat(
                data["expiresAt"].replace("Z", "+00:00")
            ) if data.get("expiresAt") else datetime.now(timezone.utc) + timedelta(seconds=expires_in_seconds),
            raw=data,
        )

    async def get_charge(self, pay_id: str) -> dict:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.get(
                f"{self.base_url}/api/jagoai-pay/v1/charges/{pay_id}",
                headers=self._headers,
            )
        resp.raise_for_status()
        return resp.json()


def get_payment_provider() -> PaymentProvider:
    if settings.pay_api_key:
        return JagoPayProvider(settings.pay_base_url, settings.pay_api_key)
    if settings.pay_mock_mode and settings.env != "production":
        return MockPaymentProvider()
    raise AppError("PAY_API_KEY JagoAI Pay belum diatur di backend", code="PAY_NOT_CONFIGURED", status_code=503)
