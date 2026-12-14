# Kontrak API — Backend ↔ Frontend SosiaBuzz

Dokumen ini adalah **kesepakatan** antara frontend (sisi penonton) dan backend.
Frontend sudah selesai dan menunggu dua endpoint di bawah.

> **Aturan utama:** frontend **tidak pernah** memanggil `pay.jagoai.dev` langsung.
> API key `jgp_...` hanya boleh ada di server.

```
Browser ──► Backend SosiaBuzz ──► JagoAI Pay (pay.jagoai.dev)
```

---

## 1. `POST /donations` — buat tagihan

Dipanggil saat penonton klik **"Lanjut ke pembayaran"**.

### Request

```json
{
  "orderId": "don_mxmpfwhvzq1z7",
  "amount": 10000,
  "name": "Nisa",
  "email": "nisa@example.com",
  "message": "Makasih live-nya!",
  "isAnonymous": false,
  "hideEmail": false,
  "creatorHandle": "diormajorie"
}
```

| Field | Tipe | Wajib | Catatan |
|---|---|---|---|
| `orderId` | string | ya | Dibuat frontend. **Pakai sebagai `appOrderId`** ke JagoAI Pay (idempoten) |
| `amount` | integer | ya | Rupiah, min 10.000 |
| `name` | string | ya | `"Anonim"` kalau anonim |
| `email` | string | ya | Untuk bukti bayar |
| `message` | string | ya | Maks 250 karakter |
| `isAnonymous` | boolean | ya | |
| `hideEmail` | boolean | tidak | Jangan tampilkan email ke kreator |
| `creatorHandle` | string | ya | Kreator penerima |

### Yang harus dilakukan backend

```js
// 1. Simpan donasi ke DB dengan status PENDING
// 2. Teruskan ke JagoAI Pay:

const res = await fetch('https://pay.jagoai.dev/api/jagoai-pay/v1/charges', {
  method: 'POST',
  headers: {
    'X-JagoaiPay-Key': process.env.JAGOAI_PAY_KEY,   // jgp_...
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    appOrderId: orderId,
    amount,
    channel: 'auto',                 // biar gateway pilih (SP = QRIS, BR = VA)
    description: `Dukungan untuk ${creatorHandle}`,
    customer: { name, email },
    metadata: { orderId, message, isAnonymous },
    expiresInSeconds: 900,           // 15 menit
  }),
})
```

### Response sukses — `200`

```json
{
  "payId": "pym_du59m1ve7x",
  "checkoutUrl": "https://pay.jagoai.dev/pay/pym_du59m1ve7x",
  "expiresAt": "2026-11-22T05:54:00.000Z"
}
```

Frontend akan `window.location.href = checkoutUrl`.

### Response error

```json
{ "error": { "code": "gateway_off", "message": "Gateway belum tersambung" } }
```

Kode yang sudah ditangani frontend:

| `code` | Pesan ke penonton |
|---|---|
| `gateway_off` | Pembayaran sedang tidak tersedia. Coba lagi beberapa saat lagi. |
| `gateway_down` | Layanan pembayaran sedang gangguan. |
| `channel_unavailable` | Metode pembayaran tidak tersedia untuk kreator ini. |
| `validation` | Data donasi belum lengkap atau tidak valid. |
| `unauthorized` | Konfigurasi pembayaran bermasalah. Hubungi kreator. |

---

## 2. `GET /donations/:payId` — cek status

Dipanggil halaman `/:handle/thank-you` setiap **3 detik** sampai status final.

### Response — `200`

```json
{
  "payId": "pym_du59m1ve7x",
  "status": "PAID",
  "amount": 10000,
  "paidAt": "2026-11-22T05:56:12.000Z"
}
```

`status` mengikuti JagoAI Pay:

| Status | Arti | Final? |
|---|---|---|
| `PENDING` | Belum dibayar | tidak |
| `REVIEW` | Bukti transfer menunggu keputusan | tidak |
| `PAID` | Lunas | **ya** |
| `REJECTED` | Bukti ditolak | **ya** |
| `EXPIRED` | Lewat batas waktu | **ya** |
| `FAILED` | Gateway menolak | **ya** |

> Kalau status `PENDING` lebih dari 60 detik, backend sebaiknya ikut menanyakan
> ke JagoAI Pay (`GET /charges/:payId`) supaya status tidak basi.

---

## 3. Webhook — `POST /webhooks/jagoai-pay`

Dipanggil **JagoAI Pay** (bukan frontend). Ini yang membuat alert muncul di overlay.

### Verifikasi tanda tangan (wajib)

```js
const sig = req.header('X-JagoaiPay-Signature')   // t=<unix>,v1=<hex>
const [t, v1] = sig.split(',').map((p) => p.split('=')[1])

const expected = crypto
  .createHmac('sha256', process.env.JAGOAI_PAY_WEBHOOK_SECRET)  // whs_...
  .update(t + '.' + rawBody)          // rawBody = body mentah, BUKAN hasil parse
  .digest('hex')

if (expected !== v1) return res.status(401).end()
if (Math.abs(Date.now() / 1000 - Number(t)) > 300) return res.status(401).end()
```

### Body

```json
{
  "apiVersion": "2026-11-01",
  "eventId": "evt_...",
  "event": "charge.paid",
  "occurredAt": "2026-11-21T05:54:00.000Z",
  "attempt": 0,
  "data": {
    "payId": "pym_du59m1ve7x",
    "status": "PAID",
    "amount": 150000,
    "metadata": { "orderId": "don_...", "message": "..." }
  }
}
```

### Yang harus dilakukan backend

1. **Verifikasi HMAC** (di atas)
2. **Idempotensi** — simpan `eventId`, tolak duplikat
3. **Balas `2xx` dalam < 8 detik** — proses berat taruh di queue
4. Cari donasi via `data.payId` atau `data.metadata.orderId`
5. Update status → `PAID`
6. Push event ke overlay (WebSocket/SSE)

### Event lain

`charge.created` · `charge.review` · `charge.paid` · `charge.rejected` · `charge.expired` · `charge.failed`

### Retry

Gagal → dicoba ulang 6×: 1m, 5m, 30m, 2j, 6j, lalu `DEAD`.
Karena itu **idempotensi wajib** — jangan sampai alert dobel.

---

## 4. Yang perlu disiapkan temanmu

| Item | Keterangan |
|---|---|
| Daftarkan aplikasi baru di console JagoAI Pay | Jangan pakai `sociabuzz-dalfa` (milik orang lain) |
| Channel | Minimal `SP` (QRIS). `BR` (BRI VA) opsional |
| URL webhook | Endpoint nyata, mis. `https://api.sosiabuzz.jagoai.dev/webhooks/jagoai-pay` |
| Simpan `jgp_...` dan `whs_...` | Tampil **sekali saja**. Simpan di env server |
| `minAmount` | Bawaan 10.000. Turunkan kalau mau donasi kecil |
| Set `VITE_API_BASE_URL` di frontend | Mis. `https://api.sosiabuzz.jagoai.dev` |

---

## 5. Status frontend & backend

| Bagian | Status |
|---|---|
| Form donasi (email, legal, 18+) | ✅ Selesai |
| Service layer `payments.js` | ✅ Selesai |
| Redirect ke `checkoutUrl` | ✅ Selesai |
| Halaman thank-you + polling | ✅ Selesai |
| Penanganan error | ✅ Selesai |
| **Backend mock (`server/index.js`)** | ✅ Selesai — `npm run mock` |
| **Penerima webhook + verifikasi HMAC** | ✅ Selesai — `/webhooks/jagoai-pay` |
| Idempotensi webhook (`eventId`) | ✅ Selesai |
| **Fallback transfer manual** | ✅ Selesai — `POST /donations` + `channel: "manual"` |
| **QR asli (uang sungguhan)** | ⏳ Butuh `JAGOAI_PAY_KEY` |

### Jalur cadangan: transfer manual

Dipakai saat QRIS membalas `503 gateway_off` / `gateway_down`.

```
POST /donations  { ..., "channel": "manual" }
→ { payId: "man_...", payableAmount: 10326, manualCode: "326",
    bank: { name: "BRI", number: "...", holder: "JagoAI" } }

POST /donations/:payId/proof      ← penonton klik "Saya sudah transfer"
→ { status: "REVIEW" }            ← BUKAN PAID; moderator tetap memverifikasi
```

**Kode unik 3 digit** ditempel ke nominal (`Rp10.000` → `Rp10.326`) supaya
moderator bisa mencocokkan mutasi masuk tanpa menebak. Tanpa ini, dua orang
yang sama-sama transfer Rp10.000 tidak bisa dibedakan.

Untuk menguji jalur ini tanpa mematikan gateway sungguhan, set
`FORCE_GATEWAY_DOWN=1` di `.env` — server akan membalas `503 gateway_off`.

### Mengaktifkan mode LIVE

Isi `.env`:

```bash
JAGOAI_PAY_KEY=jgp_...              # dari console JagoAI Pay
JAGOAI_PAY_WEBHOOK_SECRET=whs_...   # secret webhook aplikasi
```

Lalu `npm run mock`. Backend otomatis beralih dari MOCK ke LIVE dan
meneruskan permintaan ke `pay.jagoai.dev`.

Daftarkan URL webhook di console JagoAI Pay:

```
https://<domain-publik-kamu>/webhooks/jagoai-pay
```

> `localhost` tidak bisa dijangkau JagoAI Pay. Untuk uji lokal, pakai
> tunnel (cloudflared/ngrok) atau deploy backend lebih dulu.

### Hasil uji lokal (mode MOCK)

| Uji | Hasil |
|---|---|
| Signature sah | `200 {"ok":true}` |
| Signature salah | `401 signature_tidak_cocok` |
| Timestamp > 5 menit | `401 timestamp_kedaluwarsa` |
| Tanpa header | `401 header_tidak_ada` |
| Webhook mengubah status | `PENDING → PAID` ✅ |
| eventId duplikat | `200 {"duplicate":true}` ✅ |
