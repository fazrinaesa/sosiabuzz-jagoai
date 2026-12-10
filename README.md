# SosiaBuzz JagoAI

Frontend untuk sawer & donasi live streaming — halaman donasi penonton, dashboard moderator, dan overlay alert untuk OBS.

Dibuat untuk **JagoAI** sebagai lapisan pengalaman live di atas **JagoAI Pay** (QRIS).

> **Status: prototipe frontend.** Semua data masih lokal (`localStorage` + mock). Belum tersambung ke backend maupun payment gateway.

---

## Daftar Isi

- [Fitur](#fitur)
- [Tech Stack](#tech-stack)
- [Menjalankan](#menjalankan)
- [Struktur Proyek](#struktur-proyek)
- [Rute Halaman](#rute-halaman)
- [Alur Donasi](#alur-donasi)
- [Overlay OBS](#overlay-obs)
- [Design System](#design-system)
- [Lanjutan ke Produksi](#lanjutan-ke-produksi)

---

## Fitur

### Sisi kreator (console)

- **Dashboard** — total dukungan, pendapatan hari ini, rata-rata donasi, pendukung unik, grafik 14 hari, antrean verifikasi
- **Manajemen donasi** — filter per status, pencarian, aksi Verifikasi / Tolak / Tampilkan ulang
- **Pendukung** — podium top 3, tabel lengkap dengan total & frekuensi
- **Analitik** — tren harian, distribusi metode pembayaran, jam ramai
- **Pengaturan** — profil, nominal minimum, batas waktu bayar, toggle alert otomatis, filter kata kasar

### Sisi penonton

- **Halaman profil kreator** — cover, bio, target dukungan, top pendukung, pesan terbaru
- **Form donasi 3 langkah** — nominal + pesan + nama → QRIS checkout → konfirmasi
- **QRIS dinamis** — QR ter-render langsung di browser, countdown 15 menit

### Overlay

- **Alert card transparan** untuk OBS / TikTok LIVE Studio / Streamlabs
- Antrean FIFO — alert tidak saling menimpa
- 4 tema warna, durasi bisa diatur
- Realtime lintas-tab via `BroadcastChannel`

---

## Tech Stack

| Kebutuhan | Paket |
|---|---|
| Build tool | Vite 8 |
| UI | React 19 |
| Routing | React Router 7 |
| Styling | Tailwind CSS 4 |
| Ikon | lucide-react |
| QR code | qrcode.react |
| Lint | oxlint |

---

## Menjalankan

```bash
# install dependency
npm install

# dev server → http://localhost:5173
npm run dev

# build produksi
npm run build

# preview hasil build
npm run preview
```

**Kebutuhan:** Node.js 18+ (disarankan 20+).

> Pengguna Windows + PowerShell yang kena error *"running scripts is disabled"*:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
> ```

---

## Struktur Proyek

```
sosiabuzz-jagoai/
├── public/
│   └── favicon.svg
├── src/
│   ├── App.jsx                  # routing utama
│   ├── main.jsx                 # entry point
│   ├── index.css                # design token + @utility Tailwind v4
│   ├── components/
│   │   ├── Avatar.jsx           # avatar inisial dengan gradient
│   │   ├── Modal.jsx
│   │   ├── RevenueChart.jsx     # line chart SVG tanpa library
│   │   └── StatusBadge.jsx
│   ├── layouts/
│   │   └── CreatorLayout.jsx    # sidebar + topbar console
│   ├── lib/
│   │   ├── format.js            # rupiah, timeAgo, countdown
│   │   └── mockData.js          # seed data prototipe
│   ├── store/
│   │   └── StoreContext.jsx     # state global + BroadcastChannel
│   └── pages/
│       ├── LandingPage.jsx
│       ├── OverlayPage.jsx      # Browser Source OBS
│       ├── admin/               # 6 halaman console kreator
│       └── viewer/              # TribePage, SupportPage
├── postcss.config.js
├── vite.config.js
└── package.json
```

---

## Rute Halaman

| Rute | Halaman |
|---|---|
| `/` | Landing page |
| `/admin` | Dashboard kreator |
| `/admin/donasi` | Tabel donasi & verifikasi |
| `/admin/pendukung` | Daftar pendukung |
| `/admin/overlay` | Pengaturan overlay OBS |
| `/admin/analitik` | Analitik |
| `/admin/pengaturan` | Pengaturan |
| `/:handle/tribe` | Halaman publik kreator |
| `/:handle/support` | Form donasi |
| `/overlay/:handle` | Overlay OBS (transparan) |

Contoh: `http://localhost:5173/diormajorie/tribe`

---

## Alur Donasi

```
Penonton isi form (nama, nominal, pesan)
        ↓
Halaman QRIS + countdown
        ↓
Penonton bayar lewat OVО / ShopeePay / DANA / GoPay / m-banking
        ↓
Moderator cek mutasi → klik "Verifikasi" di dashboard
        ↓
Alert muncul di overlay OBS
```

**Catatan penting:** memindai QR **bukan** berarti pembayaran berhasil. Alert baru dipicu setelah pembayaran terverifikasi.

### Status donasi

| Status | Arti |
|---|---|
| `pending` | Tagihan dibuat, penonton belum bayar |
| `review` | Pembayaran masuk, menunggu verifikasi moderator |
| `verified` | Lunas & terverifikasi — alert dikirim ke overlay |
| `rejected` | Ditolak moderator |
| `expired` | Lewat batas waktu |

---

## Overlay OBS

1. Buka `/admin/overlay`, salin URL Browser Source
2. Di OBS: **Sources → + → Browser**
3. Tempel URL, set **Width 1920 × Height 1080**
4. Centang *Shutdown source when not visible* agar hemat resource

Halaman overlay memakai `body.overlay-mode` sehingga latarnya transparan — siap di-composite.

Untuk melihat indikator saat idle, tambahkan `?debug=1`:

```
http://localhost:5173/overlay/diormajorie?debug=1
```

---

## Design System

Brand JagoAI didefinisikan sebagai token di `src/index.css`:

| Token | Warna | Kegunaan |
|---|---|---|
| `jago-50` … `jago-950` | Biru `#2f5bb7` | Warna utama / brand |
| `sawer-50` … `sawer-600` | Emas `#ffb81c` | CTA donasi |
| `live` | Merah `#ef4444` | Indikator live |

Utility kustom tersedia lewat `@utility` (Tailwind v4):

```html
<button class="btn-primary">Simpan</button>
<span class="chip bg-emerald-100">Aktif</span>
<input class="input" />
<div class="card p-5">…</div>
```

> Tailwind v4 **tidak bisa** `@apply` class kustom di dalam `@layer components`. Gunakan `@utility` seperti pada `index.css`.

---

## Lanjutan ke Produksi

Prototipe ini dirancang agar mudah disambung ke backend. Titik-titik integrasi:

| Sekarang (mock) | Nanti (produksi) |
|---|---|
| `createDonation()` | `POST /charges` ke JagoAI Pay → dapat `payId` + `checkoutUrl` |
| Tombol "Simulasikan pembayaran" | Webhook `charge.paid` (verifikasi HMAC) |
| `claimPaid()` | Handler webhook yang mengubah status |
| `BroadcastChannel` | WebSocket / SSE dengan kontrak pesan sama: `{ type: 'alert', donation }` |
| `localStorage` | Database (Postgres/MySQL) |

### Yang perlu disiapkan di backend

1. **Endpoint webhook** — verifikasi `X-JagoaiPay-Signature` (`t + "." + rawBody`, HMAC-SHA256), tolak timestamp > 5 menit, balas `2xx` dalam < 8 detik
2. **Idempotensi** — simpan `eventId`, tolak duplikat (retry itu wajar)
3. **Polling cadangan** — job yang memanggil `GET /charges?appOrderId=<id>` untuk donasi `pending`, sebagai jaring pengaman kalau webhook `DEAD`
4. **Filter pesan** — blocklist kata kasar dengan normalisasi karakter (alert otomatis tampil tanpa moderator)

### Catatan operasional

- `minAmount` bawaan JagoAI Pay adalah **Rp10.000** — turunkan per-aplikasi kalau ingin donasi kecil
- Batas `expiresInSeconds` QRIS adalah **1 jam** — untuk live sebaiknya 5–15 menit
- Dana masuk ke merchant JagoAI Pay — pastikan pencatatan & pembagiannya jelas

---

## Lisensi

Prototipe internal. Belum ada lisensi publik.
