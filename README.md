# SIGUDANG | Proyek Akademik

**SIGUDANG** adalah aplikasi sistem informasi manajemen inventaris gudang berbasis web. Aplikasi membantu pencatatan barang, supplier, transaksi stok, laporan, pengguna, dan riwayat aktivitas dalam satu antarmuka.

## Teknologi

- Frontend: HTML, JavaScript, dan Tailwind CSS
- Backend: Node.js, Express.js
- Database: MySQL 8+ atau Supabase PostgreSQL
- Autentikasi: JSON Web Token (JWT) dan bcrypt
- Deployment: Vercel Services

## Fitur

- Dashboard ringkasan persediaan, stok menipis, stok habis, omzet, dan keuntungan kotor
- Manajemen barang beserta stok minimum dan status stok
- Manajemen supplier
- Transaksi barang masuk dan keluar untuk suplai, penjualan, kerusakan, atau barang kedaluwarsa
- Laporan transaksi berdasarkan rentang tanggal dengan ekspor CSV dan cetak/PDF
- Pengelolaan akun Admin dan Pegawai
- Audit Log untuk aktivitas tambah, edit, hapus, dan transaksi
- Soft delete serta pengaktifan kembali untuk barang, supplier, dan pengguna
- Pembatasan percobaan login dan pencabutan sesi melalui logout

## Struktur proyek

```text
sigudang/
├── frontend/           # Antarmuka HTML dan JavaScript
├── backend/
│   ├── config/         # Konfigurasi aplikasi dan database
│   ├── controllers/    # Logika request dan respons
│   ├── middlewares/    # Autentikasi, otorisasi, validasi, dan rate limit
│   ├── models/         # Akses dan query database
│   ├── routes/         # Endpoint REST API
│   ├── tests/          # Tes Node.js
│   └── server.js       # Entry point Express
├── database/
│   ├── script-mysql.sql
│   └── script-supabase.sql
├── docs/               # Catatan revisi dan arsitektur
├── server.js           # Entry point root untuk deployment
├── vercel.json         # Konfigurasi Vercel Services
├── DEPLOYMENT.md       # Panduan deployment Supabase dan Vercel
└── package.json
```

## Persyaratan

- Node.js 20 atau lebih baru
- npm
- MySQL 8+ untuk pengembangan lokal, atau
- Project Supabase untuk PostgreSQL dan deployment

## Menjalankan secara lokal

### 1. Instal dependensi

Jalankan dari root repository:

```bash
npm install
```

### 2. Siapkan database

#### Pilihan A: MySQL / Laragon

1. Buat database kosong, misalnya `sigudang_db`.
2. Jalankan seluruh isi `database/script-mysql.sql`.

#### Pilihan B: PostgreSQL / Supabase

1. Buat project Supabase baru atau database PostgreSQL yang kosong.
2. Jalankan seluruh isi `database/script-supabase.sql` pada SQL Editor Supabase.

Gunakan database baru/kosong saat menjalankan script awal. Script membuat tabel yang belum ada, tetapi tidak melakukan migrasi otomatis untuk struktur tabel lama.

### 3. Buat file environment

Salin contoh environment backend:

```bash
cp backend/.env.example backend/.env
```

Untuk MySQL Laragon, konfigurasi dasar:

```env
PORT=5000
NODE_ENV=development
DB_CLIENT=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=sigudang_db
DB_SSL=false
DB_POOL_MAX=10

JWT_SECRET=GANTI_DENGAN_SECRET_RANDOM_PANJANG_MINIMAL_32_KARAKTER
JWT_EXPIRES_IN=8h
INITIAL_ADMIN_SETUP_KEY=
```

Untuk PostgreSQL lokal atau Supabase:

```env
NODE_ENV=development
DB_CLIENT=postgres
DB_HOST=HOST_DATABASE
DB_PORT=5432
DB_USER=USERNAME_DATABASE
DB_PASSWORD=PASSWORD_DATABASE
DB_NAME=postgres
DB_SSL=true
DB_POOL_MAX=10

JWT_SECRET=GANTI_DENGAN_SECRET_RANDOM_PANJANG_MINIMAL_32_KARAKTER
JWT_EXPIRES_IN=8h
INITIAL_ADMIN_SETUP_KEY=KUNCI_SETUP_SEMENTARA
```

Pada pengembangan lokal, `INITIAL_ADMIN_SETUP_KEY` dapat dipakai untuk membuat akun Admin pertama melalui halaman setup aplikasi.

### 4. Jalankan aplikasi

```bash
npm run dev
```

Buka `http://localhost:5000`. Backend Express juga menyajikan frontend statis pada mode development.

## Peran pengguna

### Admin

Admin dapat mengelola:

- Barang dan supplier
- Pengguna beserta perubahan role
- Transaksi stok
- Laporan dan dashboard lengkap
- Audit Log
- Pemulihan data yang dinonaktifkan

### Pegawai

Pegawai dapat:

- Melihat dashboard dan data operasional
- Melihat barang dan supplier
- Membuat transaksi stok
- Melihat laporan operasional

Data harga beli, ringkasan keuangan, pengelolaan pengguna, dan Audit Log dibatasi untuk Admin.

## Endpoint API utama

Semua endpoint aplikasi menggunakan prefix `/api`.

| Metode | Endpoint | Fungsi |
| --- | --- | --- |
| `GET` | `/api/health` | Mengecek koneksi database |
| `GET` | `/api/setup/status` | Mengecek apakah setup Admin diperlukan |
| `POST` | `/api/setup/admin` | Membuat Admin pertama |
| `POST` | `/api/auth/login` | Login pengguna |
| `POST` | `/api/auth/logout` | Logout dan pencabutan sesi aktif |
| `GET` | `/api/auth/me` | Informasi pengguna aktif |
| `GET/POST` | `/api/barang` | Melihat atau menambah barang |
| `PUT/DELETE` | `/api/barang/:id` | Mengubah atau menonaktifkan barang |
| `PATCH` | `/api/barang/:id/activate` | Mengaktifkan kembali barang |
| `GET/POST` | `/api/suppliers` | Melihat atau menambah supplier |
| `PUT/DELETE` | `/api/suppliers/:id` | Mengubah atau menonaktifkan supplier |
| `PATCH` | `/api/suppliers/:id/activate` | Mengaktifkan kembali supplier |
| `GET/POST` | `/api/transaksi` | Melihat atau mencatat transaksi |
| `GET` | `/api/dashboard` | Ringkasan dashboard |
| `GET` | `/api/laporan` | Laporan berdasarkan periode |
| `GET` | `/api/audit-log` | Riwayat audit (Admin) |
| `GET/POST` | `/api/users` | Melihat atau menambah pengguna (Admin) |
| `PUT/DELETE` | `/api/users/:id` | Mengubah atau menonaktifkan pengguna (Admin) |
| `PATCH` | `/api/users/:id/activate` | Mengaktifkan kembali pengguna (Admin) |

## Keamanan sesi

- Password disimpan dalam bentuk hash bcrypt.
- Endpoint terlindungi memerlukan JWT.
- Setiap login membuat catatan sesi pada tabel `t_sesi`.
- Logout mencabut sesi perangkat yang sedang digunakan.
- Perubahan password, perubahan role, atau penonaktifan akun membatalkan token lama melalui `token_version`.
- Percobaan login dibatasi menggunakan penyimpanan berbasis memori pada development dan tabel `t_rate_limit` pada production.

## Pengujian

Jalankan tes dari root repository:

```bash
npm test
```

Pengujian mencakup rate limiting, integritas source, konfigurasi Vercel, alur logout, validasi skema database, dan default keamanan JWT. Pengujian API integrasi memerlukan dependency aplikasi dan database yang aktif.

## Deployment

Untuk deployment production dengan satu domain Vercel dan Supabase PostgreSQL:

1. Jalankan `database/script-supabase.sql` pada database Supabase baru.
2. Gunakan root repository sebagai Root Directory pada Vercel.
3. Pilih Framework Preset **Services**.
4. Isi environment variable database, JWT, dan setup Admin.
5. Deploy lalu lakukan checklist dari `/api/health`.

Panduan lengkap tersedia di [DEPLOYMENT.md](DEPLOYMENT.md).
