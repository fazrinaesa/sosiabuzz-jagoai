# JagoBuzz API

Backend FastAPI untuk role creator — sesuai PRD §9.

## Menjalankan

```bash
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8099
```

- Dokumentasi interaktif: http://127.0.0.1:8099/docs
- Health check: http://127.0.0.1:8099/health

Database default SQLite (`jagobuzz.db`), dibuat otomatis saat start. Untuk
production ganti `DATABASE_URL` ke `postgresql+asyncpg://...`.

## Penyimpanan file

Gambar profil, sampul, barang, latar overlay, dan media pendukung dikirim melalui
backend ke CDNKroombox bila `KROOMBOX_API_KEY` diatur. Backend menunggu aset
siap lalu mengembalikan `assetId` dan URL pengiriman. Kunci hanya ada di
environment backend; jangan memakai variabel `VITE_*` untuk kunci ini.

Atur `KROOMBOX_API_KEY` di `backend/.env` untuk FastAPI atau `.env` root untuk
backend Node. Tanpa kunci, mode development memakai penyimpanan lokal;
mode production menolak unggahan dengan pesan konfigurasi yang jelas.

SQLite tetap dipakai untuk pengembangan lokal. Untuk transaksi, ledger, akun,
dan pengaturan kreator di production, gunakan PostgreSQL; simpan ID aset CDN,
URL pengiriman, MIME, ukuran, dan pemilik sebagai metadata, bukan bytes file.

## JagoAI Pay dan riwayat donasi

Form pemberi donasi membuat tagihan melalui FastAPI `POST /api/v1/donations`.
Baris donasi langsung disimpan di tabel `donations`, lalu event `charge.paid`
yang sah memperbarui status dan mencatat kredit satu kali di `ledger_entries`.
Halaman creator membaca riwayat dari tabel tersebut. `PAY_API_KEY` harus berisi
kunci aplikasi `sosiabuzz-jagoai` dari konsol JagoAI Pay; email/password operator
tidak digunakan oleh API. Tanpa kunci, pembuatan tagihan ditolak dengan 503,
kecuali `PAY_MOCK_MODE=true` untuk uji lokal.

Atur URL webhook aplikasi di konsol JagoAI Pay ke
`https://<domain-publik>/api/v1/webhooks/jagoai-pay` dan atur
`PAY_WEBHOOK_SECRET` sesuai rahasia webhook aplikasi. `localhost` tidak dapat
menerima webhook dari layanan publik. Endpoint status donasi juga menanyakan
gateway sebagai cadangan saat pemberi donasi membuka halaman hasil pembayaran.
Angka penghasilan di menu Saldo berasal dari donasi terverifikasi; status
transfer ke rekening tetap dikelola JagoAI Pay.

## Konfigurasi

Semua lewat environment atau file `backend/.env`:

| Variabel | Default | Keterangan |
|---|---|---|
| `DATABASE_URL` | `sqlite+aiosqlite:///./jagobuzz.db` | Koneksi database |
| `JWT_SECRET` | dev-secret | **Wajib diganti di production** |
| `PAY_API_KEY` | kosong | Kunci aplikasi JagoAI Pay untuk membuat tagihan nyata |
| `PAY_MOCK_MODE` | `false` | `true` hanya untuk uji lokal tanpa pembayaran nyata |
| `PAY_WEBHOOK_SECRET` | dev-webhook-secret | Kunci HMAC verifikasi webhook |
| `SERVICE_FEE_RATE` | `0.05` | Biaya layanan platform |
| `MIN_DONATION_AMOUNT` | `10000` | Batas minimum gateway |
| `MIN_PAYOUT_AMOUNT` | `5000` | Minimum pencairan |

> **API key tidak pernah dikirim ke browser.** Frontend memanggil backend,
> backend memanggil JagoAI Pay. Lihat PRD §13.3.

## Test

```bash
cd backend
python -m pytest -q          # 26 test
python smoke_test.py         # jalankan server dulu di port 8099
```

Test memakai database sementara sendiri (lihat `tests/conftest.py`), jadi
tidak menyentuh `jagobuzz.db`.

## Cakupan

26 operasi pada 23 path:

- **Auth** — register, login (lockout 5×), refresh (rotasi), logout, verifikasi email
- **Creator** — profil, pengaturan (nominal min, biaya, filter kata, TTS)
- **Publik** — halaman kreator: total, target, top supporters, pesan terbaru
- **Donasi** — buat tagihan (idempoten via `X-Idempotency-Key`), status, riwayat,
  sembunyikan pesan, balas pesan, review transaksi
- **Webhook** — verifikasi HMAC, toleransi 5 menit, idempotensi `event_id`,
  deteksi nominal tidak sesuai → `review`
- **Saldo** — dihitung dari ledger, bukan kolom yang dimutasi
- **Pencairan** — rekening tujuan, minimum, cek saldo
- **Analitik** — ringkasan harian, per jam, per metode
- **Overlay** — token per jenis (alert/top10/recent/goal/qr), rotasi token

## Keputusan desain penting

**Saldo dari ledger.** `available` dihitung dari total `ledger_entries`, bukan
`sum(donations) - sum(payouts)`. Payout menulis entri `payout_debit` negatif,
sehingga pengurangan hanya terjadi sekali. Ini sempat salah di iterasi pertama
dan tertangkap oleh test.

**Idempotensi berlapis.** `appOrderId` mencegah tagihan ganda saat pendukung
klik dua kali; `event_id` mencegah saldo bertambah dua kali saat provider
retry webhook.

**Nominal tidak cocok → review.** Bukan verified, bukan rejected. Kreator yang
memutuskan lewat endpoint `/donations/{id}/review`.
