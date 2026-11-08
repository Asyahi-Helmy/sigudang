# Backend SIGUDANG (struktur modular)

Backend dipisahkan mengikuti struktur proyek SIGUDANG sebelumnya: `config`, `controllers`, `models`, `routes`, dan `middlewares`. Folder `utils` berisi helper respons dan error.

## Struktur
- `server.js`: entry point, memasang middleware global dan seluruh router.
- `config/`: koneksi database MySQL/PostgreSQL dan konfigurasi Express.
- `controllers/`: logika request/response setiap fitur.
- `models/`: query dan akses data.
- `routes/`: pemetaan endpoint ke controller dan middleware.
- `middlewares/`: autentikasi JWT, pembatasan Admin, dan validasi request.
- `utils/`: helper respons, async handler, dan penanganan error.

## Menjalankan
1. `npm install`
2. Salin `.env.example` menjadi `.env`, lalu isi konfigurasi database dan `JWT_SECRET`.
3. Jalankan SQL dari folder `../database/` sesuai database yang dipakai.
4. `npm run dev`

Endpoint tetap menggunakan prefix `/api` seperti versi sebelumnya. Audit Log hanya dapat diakses Admin.


## Endpoint utama
- `POST /api/users`: membuat akun baru (Admin).
- `GET /api/users`: melihat akun aktif dan nonaktif (Admin).
- `DELETE /api/users/:id`: menonaktifkan akun (soft delete).
- `PATCH /api/users/:id/activate`: mengaktifkan kembali akun.
- `GET /api/barang?include_inactive=1`: Admin melihat barang aktif dan nonaktif; tanpa parameter hanya barang aktif.
- `PATCH /api/barang/:id/activate`: mengaktifkan kembali barang.
- `GET /api/suppliers?include_inactive=1`: Admin melihat supplier aktif dan nonaktif; tanpa parameter hanya supplier aktif.
- `PATCH /api/suppliers/:id/activate`: mengaktifkan kembali supplier.

Pengaktifan kembali mengubah `status_aktif` menjadi `1`, sehingga data tampil lagi pada daftar aktif. Data transaksi lama tetap terhubung karena baris master tidak dihapus permanen. Aksi pemulihan tercatat di Audit Log sebagai aktivitas `Edit`.

## Pemulihan data dari UI
1. Login sebagai Admin.
2. Buka Data Barang atau Supplier.
3. Klik **Tampilkan data nonaktif**.
4. Pada data yang ingin dipulihkan, klik **Aktifkan kembali**.
5. Untuk akun pengguna, buka menu Pengguna dan klik **Aktifkan kembali** pada akun berstatus Nonaktif.

Akun Admin aktif terakhir tidak dapat dinonaktifkan. Pengguna juga tidak dapat menonaktifkan akun sendiri.


## Sesi dan JWT

- Masa berlaku JWT diatur melalui `JWT_EXPIRES_IN` (default `8h`).
- Setiap login membuat catatan sesi pada `t_sesi`.
- Logout mencabut sesi browser/perangkat yang sedang digunakan.
- Perubahan password/role dan penonaktifan akun menaikkan `token_version` untuk membatalkan seluruh token lama milik akun tersebut.

## Pembatasan percobaan login

- Pada production, login dan setup memakai tabel `t_rate_limit` agar hitungan dibagi antar-instance Vercel.
- Pada development/test, rate limiter memakai memori lokal.
- Pastikan script database terbaru dijalankan agar tabel `t_rate_limit` tersedia.
