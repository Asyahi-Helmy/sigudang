# Deployment SIGUDANG: satu proyek Vercel Services + Supabase PostgreSQL

Arsitektur: GitHub Private -> satu proyek Vercel (Frontend + Backend Services) -> Supabase PostgreSQL.
Frontend disajikan sebagai static service. Express API berjalan sebagai backend service. Keduanya menggunakan satu domain Vercel.

## 1. Struktur dan konfigurasi Vercel

- `vercel.json` berada di root repository dan mendefinisikan dua service.
- `frontend/` adalah service statis yang menyajikan `index.html` dan JavaScript.
- `backend/` adalah service Express dengan entrypoint `server.js`.
- Request `/api` dan `/api/*` diarahkan ke backend; rute lain diarahkan ke frontend.
- Root Directory proyek Vercel harus `.` (root repository), bukan `backend/` atau `frontend/`.

**Penting:** pada pengaturan proyek Vercel, pilih Framework Preset **Services**. Konfigurasi ini memakai properti `services` dan `rewrites` pada `vercel.json`; jangan memilih `Other`.

## 2. Siapkan Supabase

1. Buat project Supabase baru/kosong.
2. Buka **SQL Editor**.
3. Jalankan seluruh isi `database/script-supabase.sql`.
4. Pastikan tabel berikut terbentuk: `t_user`, `t_sesi`, `t_rate_limit`, `t_supplier`, `t_barang`, `t_transaksi`, dan `t_audit_log`.
5. Buka **Connect** di dashboard Supabase dan pilih **Transaction Pooler**.
6. Catat host, port, username, password database, dan nama database sesuai informasi yang ditampilkan Supabase.

Untuk deployment serverless, gunakan Transaction Pooler bila tersedia. Port yang sering digunakan adalah `6543`, tetapi ikuti nilai aktual dari dashboard project milikmu.

## 3. Push source ke GitHub

1. Pertahankan repository lama sebagai cadangan.
2. Salin isi folder hasil revisi ke root repository.
3. Pastikan `.env`, `node_modules`, dan folder `.vercel` tidak ikut di-commit.
4. Commit dan push seluruh struktur dari root repository.

Repository boleh tetap **Private**. Saat import ke Vercel, berikan akses ke repository tersebut.

## 4. Buat proyek Vercel

1. Import repository GitHub Private ke Vercel.
2. Atur **Root Directory** ke `.`.
3. Atur **Framework Preset** ke **Services**.
4. Jangan mengubah root service yang sudah ditentukan di `vercel.json`.
5. Biarkan konfigurasi build/install per service mengikuti deteksi Vercel dan package manifest masing-masing.
6. Isi Environment Variables sebelum deployment production.

Jika pilihan **Services** tidak tersedia pada akun/proyek, jangan mengganti preset ke `Other` untuk konfigurasi ini. Hentikan proses dan audit ulang arsitektur deployment terlebih dahulu.

## 5. Environment Variables Vercel

Tambahkan untuk **Production**. Tambahkan juga pada Preview bila kamu akan menguji deployment Preview.

```env
NODE_ENV=production
DB_CLIENT=postgres
DB_HOST=HOST_TRANSACTION_POOLER_SUPABASE
DB_PORT=6543
DB_USER=USERNAME_POOLER_SUPABASE
DB_PASSWORD=PASSWORD_DATABASE_SUPABASE
DB_NAME=postgres
DB_SSL=true
DB_POOL_MAX=1
JWT_SECRET=SECRET_RANDOM_MINIMAL_32_KARAKTER
JWT_EXPIRES_IN=8h
INITIAL_ADMIN_SETUP_KEY=KUNCI_SETUP_RANDOM_BERBEDA_DARI_JWT
```

Catatan:
- Ikuti host, port, username, dan database aktual yang muncul pada tombol **Connect** Supabase. Jangan menyalin contoh placeholder di atas sebagai nilai asli.
- `JWT_SECRET` dan `INITIAL_ADMIN_SETUP_KEY` harus acak, berbeda satu sama lain, dan minimal 32 karakter.
- `DB_PASSWORD` adalah password database Supabase, bukan Supabase anon key atau service-role key.
- `DB_SSL=true` mengenkripsi koneksi PostgreSQL. Untuk memverifikasi sertifikat server, unduh CA certificate dari Supabase Database Settings, masukkan isi PEM ke `DB_SSL_CA`, lalu set `DB_SSL_REJECT_UNAUTHORIZED=true`. Tanpa pengaturan itu, koneksi tetap terenkripsi tetapi sertifikat server tidak diverifikasi.
- Frontend dan API memakai domain yang sama, sehingga `FRONTEND_ORIGIN` tidak diperlukan pada production.
- Jangan memasukkan secret server ke kode frontend atau repository.

`INITIAL_ADMIN_SETUP_KEY` diperlukan saat membuat Admin pertama. Setelah Admin pertama berhasil dibuat, hapus variabel ini dari Vercel lalu redeploy. Endpoint setup akan menolak pembuatan Admin baru ketika kunci tidak dikonfigurasi.

## 6. Deploy dan tes setelah deployment

Setelah deployment selesai, uji dari domain Vercel:

1. `https://DOMAIN-VERCEL/` — halaman autentikasi SIGUDANG tampil.
2. `https://DOMAIN-VERCEL/api/health` — harus mengembalikan status database `connected`.
3. Buat Admin pertama melalui halaman awal aplikasi.
4. Login sebagai Admin, buat data supplier dan barang, lalu uji transaksi masuk/keluar.
5. Uji laporan, Audit Log, soft delete, dan pemulihan data.
6. Buat akun Pegawai dan pastikan menu/fungsi Admin tidak bisa diakses oleh Pegawai.
7. Klik tombol **Logout**. Aplikasi mengirim `POST /api/auth/logout`, mencabut sesi aktif di database, lalu membersihkan token lokal.
8. Coba buka kembali endpoint yang dilindungi menggunakan token lama; server harus menolak token tersebut.

Periksa Vercel Runtime Logs dan `/api/health` bila ada respons 500.

## 7. Catatan keamanan dan batas pengujian

- JWT memiliki masa berlaku default 8 jam (`JWT_EXPIRES_IN=8h`). Logout mencabut sesi aktif di database. Perubahan password/role dan penonaktifan akun membatalkan token lama melalui `token_version`.
- Rate limiter production menyimpan hitungan berbasis hash IP di `t_rate_limit`, sehingga batas percobaan dibagi antar-instance Vercel. Development/test menggunakan memori lokal.
- Tabel `t_sesi` dan `t_rate_limit` wajib dibuat melalui script database terbaru.
- Database script ini ditujukan untuk database baru/kosong. Jangan mengandalkan `CREATE TABLE IF NOT EXISTS` untuk memigrasikan struktur database lama.
- Tes otomatis lokal tidak menggantikan tes integrasi langsung dengan Supabase dan deployment Vercel. Jalankan checklist pada bagian 6 sebelum aplikasi dipakai.
