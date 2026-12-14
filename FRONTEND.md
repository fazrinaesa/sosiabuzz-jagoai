# Frontend — JagoBuzz Creator

React + Vite. Bisa berjalan dalam **dua mode**.

## Mode demo (tanpa backend)

```bash
npm install
npm run dev
```

Semua data disimpan di `localStorage`. Halaman publik, overlay, dan console
kreator berfungsi penuh dengan data contoh. Cocok untuk demo dan kerja UI.

## Mode API (tersambung ke backend)

1. Jalankan backend lebih dulu:
   ```bash
   cd backend
   python -m uvicorn app.main:app --port 8099
   ```

2. Salin `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
   Isinya:
   ```
   VITE_API_URL=http://127.0.0.1:8099/api/v1
   ```

3. Jalankan frontend:
   ```bash
   npm run dev
   ```

4. Buka `/masuk` untuk login atau daftar.

> Vite membaca `.env` hanya saat start. Setelah mengubah `.env`, **restart**
> `npm run dev`. Mengosongkan `VITE_API_URL` mengembalikan aplikasi ke mode demo.

## Arsitektur penyambungan

```
Komponen  →  useStore()  →  StoreContext  →  lib/api.js  →  backend
                                    ↓
                            lib/apiMappers.js
```

- **`src/lib/api.js`** — semua panggilan HTTP, penyimpanan token, refresh
  otomatis saat 401, dan `ApiError` agar pemanggil bisa membedakan jenis gagal.
- **`src/lib/apiMappers.js`** — menerjemahkan `snake_case` dari backend ke
  bentuk `camelCase` yang dipakai komponen. Kalau kontrak backend berubah,
  hanya file ini yang disentuh.
- **`src/store/StoreContext.jsx`** — satu permukaan API untuk komponen. Di mode
  API, aksi tulis memanggil backend lalu menyegarkan state; di mode demo, aksi
  yang sama hanya mengubah reducer.

Karena itu **komponen tidak diubah** saat penyambungan — semua perbedaan
bentuk data diserap lapisan mapper.

## Yang masih lokal meski mode API aktif

| Fitur | Alasan |
|---|---|
| Blokir pendukung | Belum ada endpoint di backend |
| Edit target dukungan | Backend baru punya `POST /goals`, belum `PATCH` |
| Tema overlay & preferensi tampilan | Sebagian tersimpan di backend, sebagian di state lokal |
| Alert realtime ke OBS | Masih lewat `BroadcastChannel` (satu browser). Produksi butuh SSE/WebSocket |

## Verifikasi

```bash
npm run lint     # 0 warning
npm run build
```

Sudah diuji end-to-end terhadap backend berjalan: login, memuat donasi,
menyembunyikan pesan, membalas pesan — semuanya tersimpan di database
(diverifikasi langsung lewat query SQL).
