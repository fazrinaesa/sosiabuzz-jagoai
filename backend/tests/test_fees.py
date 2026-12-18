"""Test unit untuk perhitungan biaya — logika paling berisiko di produk.

Angka acuan diambil dari tabel PRD §11.2.
"""
from app.services.fees import available_balance, compute_fees, mask_account, mask_email


def test_service_fee_default_borne_by_creator():
    """Kreator menanggung 5%, pendukung menanggung gateway."""
    f = compute_fees(10_000, service_borne_by="creator", gateway_borne_by="supporter")
    assert f.service_fee == 500
    assert f.net_amount == 9_500
    assert f.total_paid == 10_000


def test_service_fee_borne_by_supporter():
    """Pendukung menanggung 5%, kreator menerima penuh."""
    f = compute_fees(10_000, service_borne_by="supporter", gateway_borne_by="supporter")
    assert f.service_fee == 500
    assert f.net_amount == 10_000
    assert f.total_paid == 10_500


def test_both_borne_by_creator():
    """Kreator menanggung layanan + gateway."""
    f = compute_fees(
        100_000, service_borne_by="creator", gateway_borne_by="creator", gateway_fee=1_000
    )
    assert f.service_fee == 5_000
    assert f.net_amount == 94_000
    assert f.total_paid == 100_000


def test_both_borne_by_supporter():
    f = compute_fees(
        100_000, service_borne_by="supporter", gateway_borne_by="supporter", gateway_fee=1_000
    )
    assert f.net_amount == 100_000
    assert f.total_paid == 106_000


def test_minimum_amount_not_negative():
    """Nominal kecil dengan biaya besar tidak boleh menghasilkan saldo negatif."""
    f = compute_fees(1_000, service_borne_by="creator", gateway_borne_by="creator", gateway_fee=2_000)
    assert f.net_amount == 0


def test_rounding_is_integer():
    """Pembulatan harus menghasilkan integer, bukan float."""
    f = compute_fees(33_333, service_borne_by="creator")
    assert isinstance(f.net_amount, int)
    assert isinstance(f.service_fee, int)
    assert f.service_fee == 1_667  # 33333 * 0.05 = 1666.65 -> 1667


def test_available_balance():
    assert available_balance(100_000, 30_000, 10_000) == 60_000
    assert available_balance(10_000, 30_000, 0) == 0  # tidak boleh negatif


def test_mask_account_keeps_last_four():
    assert mask_account("882044719902") == "********9902"
    assert mask_account("123") == "***"


def test_mask_email():
    assert mask_email("budi@example.com") == "b***@e***.com"
    assert mask_email(None) is None
    assert mask_email("bukan-email") is None
