# Deployment SIGUDANG: satu proyek Vercel + Supabase PostgreSQL

Arsitektur: GitHub (Private) -> satu proyek Vercel (frontend statis + Express backend) -> Supabase PostgreSQL.
Backend tidak di-host pada layanan terpisah. Express dijalankan sebagai Vercel Function dan melayani frontend dari domain yang sama.

## 1. Struktur

- `server.js` (root): entry point Express untuk deteksi backend Node.js oleh Vercel.
- `vercel.json`: menyertakan file frontend ke dalam bundle Function agar Express dapat menyajikannya.
- `backend/`: seluruh routes, controllers, models, middleware, dan koneksi database tetap modular.
- `frontend/`: file HTML, JavaScript, dan aset frontend; dilayani oleh Express pada domain yang sama.
- `database/script-supabase.sql`: skema PostgreSQL untuk database Supabase baru/kosong.

## 2. Siapkan Supabase

1. Buat project Supabase.
2. Buka SQL Editor.
3. Jalankan seluruh `database/script-supabase.sql` pada project database baru/kosong.
4. Buka **Connect** di dashboard Supabase dan pilih **Transaction Pooler**.
5. Catat host, port, username, password database, dan nama database. Jangan menaruh password atau connection string di GitHub.

Untuk Vercel/serverless gunakan Transaction Pooler (umumnya port `6543`) bila tersedia. Ikuti persis host dan username yang ditampilkan menu Connect project milikmu.

## 3. Push source ke GitHub

1. Pertahankan repository lama sebagai cadangan.
2. Salin isi folder ZIP revisi ini ke working copy repository yang akan dipakai (jangan menimpa repository cadangan).
3. Pastikan `.env` dan `node_modules` tidak ikut di-commit.
4. Commit dan push seluruh struktur dari root repository. Jangan set Root Directory Vercel ke `backend/` atau `frontend/`.

## 4. Buat proyek Vercel

1. Import repository GitHub Private ke Vercel dan berikan akses repository kepada Vercel.
2. **Root Directory**: `.` (root repository).
3. **Framework Preset**: Other.
4. **Build Command**: kosong / default.
5. **Output Directory**: kosong / default.
6. Install Command: `npm install` (atau default Vercel).
7. Deploy setelah Environment Variables diisi.

## 5. Environment Variables Vercel

Tambahkan untuk Production (dan Preview jika akan menguji Preview):

```env
NODE_ENV=production
DB_CLIENT=postgres
DB_HOST=HOST_TRANSACTION_POOLER_SUPABASE
DB_PORT=6543
DB_USER=USERNAME_POOLER_SUPABASE
DB_PASSWORD=PASSWORD_DATABASE_SUPABASE
DB_NAME=postgres
DB_SSL=true
DB_POOL_MAX=3
JWT_SECRET=ISI_SECRET_RANDOM_PANJANG_BARU
JWT_EXPIRES_IN=8h
INITIAL_ADMIN_SETUP_KEY=BUAT_KUNCI_ACAK_PANJANG
```

`FRONTEND_ORIGIN` tidak wajib untuk frontend dan API satu domain. Jika nanti ada frontend dari domain lain, tambahkan domain itu sebagai daftar origin dipisahkan koma.

Buat `JWT_SECRET` dan `INITIAL_ADMIN_SETUP_KEY` acak dan berbeda, masing-masing minimal 32 karakter. Jangan gunakan nilai contoh. Jangan pernah memasukkan password database atau secret server ke file frontend.

`INITIAL_ADMIN_SETUP_KEY` hanya dipakai saat membuat Admin pertama. Setelah Admin berhasil dibuat, hapus variabel tersebut dari Vercel lalu redeploy.

## 6. Deploy dan pengujian

Setelah deployment selesai, uji:

1. Buka `https://DOMAIN-VERCEL/` — halaman login SIGUDANG harus tampil.
2. Buka `https://DOMAIN-VERCEL/api/health` — hasil harus menunjukkan `database: postgres` dan `status: connected`.
3. Uji pembuatan Admin pertama, login, role Admin/Pegawai, CRUD barang dan supplier, transaksi masuk/keluar, stok, laporan, Audit Log, soft delete, dan pemulihan data.
4. Periksa Vercel Runtime Logs jika API menghasilkan 500.

## 7. Catatan penting sebelum dipakai sungguhan

- File ZIP sumber awal memuat `backend/.env`; file tersebut sengaja tidak disertakan dalam paket deployment. Jika password/secret pernah dipakai, rotasi sebelum online.
- Endpoint setup Admin pertama sekarang mewajibkan `INITIAL_ADMIN_SETUP_KEY` pada production. Setelah Admin pertama dibuat, hapus variabel tersebut dari Vercel dan redeploy.
- Rate limit login dan setup belum terdistribusi. Untuk perlindungan lebih kuat di serverless, gunakan rate limiter berbasis storage bersama.
- Tes lokal/sintaks tidak menggantikan pengujian integrasi dengan project Supabase dan deployment Vercel yang sebenarnya.
- Vercel Function bersifat serverless; jangan mengandalkan proses server yang berjalan terus-menerus atau penyimpanan file lokal permanen.
