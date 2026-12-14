"""Perhitungan biaya & saldo. Semua nominal integer rupiah.

Aturan (PRD §2.5, §11.2):
- Biaya layanan 5% dipotong dari nominal dukungan.
- Biaya gateway ditambahkan ke tagihan pendukung (default) atau dipotong
  dari kreator, tergantung pengaturan.
"""
from dataclasses import dataclass

from ..config import settings


@dataclass(frozen=True)
class FeeBreakdown:
    amount: int
    service_fee: int
    gateway_fee: int
    total_paid: int
    net_amount: int


def service_fee(amount: int, rate: float | None = None) -> int:
    return round(amount * (settings.service_fee_rate if rate is None else rate))


def compute_fees(
    amount: int,
    *,
    service_borne_by: str = "creator",
    gateway_borne_by: str = "supporter",
    gateway_fee: int = 0,
) -> FeeBreakdown:
    """Hitung pembagian biaya untuk satu dukungan.

    service_borne_by='creator'    -> kreator menerima amount - 5%
    service_borne_by='supporter'  -> kreator menerima amount, pendukung bayar +5%
    gateway_borne_by='supporter'  -> gateway fee ditambahkan ke tagihan
    gateway_borne_by='creator'    -> gateway fee dipotong dari penerimaan kreator
    """
    svc = service_fee(amount)

    if service_borne_by == "supporter":
        total_paid = amount + svc
        net = amount
    else:
        total_paid = amount
        net = amount - svc

    if gateway_borne_by == "supporter":
        total_paid += gateway_fee
    else:
        net -= gateway_fee

    return FeeBreakdown(
        amount=amount,
        service_fee=svc,
        gateway_fee=gateway_fee,
        total_paid=total_paid,
        net_amount=max(net, 0),
    )


def available_balance(earned: int, paid_out: int, in_flight: int) -> int:
    return max(earned - paid_out - in_flight, 0)


def mask_account(number: str) -> str:
    """Tampilkan 4 digit terakhir saja."""
    digits = "".join(c for c in number if c.isdigit())
    if len(digits) <= 4:
        return "*" * len(digits)
    return "*" * (len(digits) - 4) + digits[-4:]


def mask_email(email: str | None) -> str | None:
    if not email or "@" not in email:
        return None
    local, _, domain = email.partition("@")
    return f"{local[0]}***@{domain[0]}***.com"
