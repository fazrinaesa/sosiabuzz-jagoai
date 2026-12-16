# Uji LIVE JagoAI Pay — 14 Desember 2026

Catatan hasil uji integrasi pembayaran sungguhan (bukan mock) untuk aplikasi
SosiaBuzz JagoAI.

## Ringkasan

| Tahap | Hasil |
|---|---|
| Daftar aplikasi di console `pay.jagoai.dev` | BERHASIL |
| Kunci API `jgp_` diterima gateway | BERHASIL |
| Buat tagihan Rp10.000 lewat API | BERHASIL (HTTP 201) |
| Tagihan muncul di console | BERHASIL |
| Halaman QRIS Duitku terbuka | BERHASIL |
| Alur form penonton sampai redirect checkout | BERHASIL |
| Status tagihan berubah menjadi PAID | BELUM — diblokir bug gateway |

## Bukti yang dikumpulkan

Aplikasi terdaftar di console dengan kode `sosiabuzz-jagoai`, channel BR dan SP.

Tagihan yang dibuat:

| payId | appOrderId | Status akhir |
|---|---|---|
| `pym_za7utl6agd` | a3-uji-pertama-2026 | FAILED |
| `pym_rrhpitirto` | a3-bayar-sekarang | FAILED |
| `pym_4gpon7l7go` | don_mxn3soos4qyod (dari UI) | FAILED |
| `pym_q12gqh3nkn` | diag60-... (diagnosa) | FAILED |

Semua tagihan punya `payMethod.qrisString` sepanjang 228 karakter dan
`paidAt` bernilai `null`.

Halaman pembayaran yang benar-benar terbuka:
`https://passport.duitku.com/TopUp/v2/TopUpQrisPaymentPage.aspx?reference=SP26JDPZND1QSVC5PF1`

Host `passport.duitku.com` adalah Duitku produksi, bukan sandbox.

## Temuan utama: tagihan jatuh ke FAILED pada detik ke-62

Pemantauan berurutan pada satu tagihan:

```
create  HTTP 201 -> status PENDING
cek ~30s : PENDING
cek ~50s : PENDING
cek ~62s : FAILED   paidAt null
```

Jadi tagihan berubah FAILED tepat setelah pencocokan status otomatis 60 detik
yang dijalankan gateway. Penyebabnya ada di sisi gateway atau jembatan
jamy menuju Duitku, bukan di aplikasi SosiaBuzz.

Akibatnya pembayaran tidak bisa diselesaikan dengan aman: jendela PENDING
hanya sekitar 60 detik, sementara QR Duitku tetap berlaku sampai 1 jam.
Kalau penonton membayar setelah detik ke-62, uang bisa terpotong tetapi
tagihan tetap tercatat FAILED.

## Gangguan sementara yang juga teramati

Sekitar pukul 16.50 WIB, `GET /api/jagoai-pay/v1/channels` dan pembuatan
tagihan mengembalikan HTTP 500 `{"code":"internal"}` selama beberapa menit.
Gangguan ini pulih sendiri. Kunci API tetap valid sepanjang gangguan
(kunci salah tetap ditolak dengan 401 `Kunci API tidak dikenal`).

## Yang diperbaiki di aplikasi

1. `server/index.js` — `getDonation` sekarang menanyakan status ke gateway
   bila tagihan masih belum lunas (`refreshFromGateway`), dibatasi satu
   permintaan per 5 detik per tagihan. Sebelumnya status hanya dibaca dari
   memori sehingga tagihan akan tertahan PENDING selamanya tanpa webhook.

2. `server/index.js` — masa bayar tagihan sekarang mengikuti variabel
   `PAY_EXPIRY_SECONDS` (default 900 detik). Nila di `.env` diisi 3600 agar
   penonton punya waktu cukup untuk memindai QRIS.

## Yang masih dibutuhkan

1. Perbaikan pencocokan status di gateway (`pay.jagoai.dev`) supaya tagihan
   yang belum dibayar tidak langsung FAILED pada detik ke-60.
2. URL webhook publik bila ingin notifikasi otomatis. Tanpa URL webhook,
   semua event berstatus DEAD. Untuk sementara aplikasi memakai polling
   sebagai pengganti.

## Catatan biaya

Dari `GET /channels`: SP (ShopeePay QRIS) biaya 0, BR (BRI Virtual Account)
biaya Rp3.000, manual-transfer biaya 0. Untuk donasi Rp10.000, channel BR
memakan 30 persen dari nominal.
