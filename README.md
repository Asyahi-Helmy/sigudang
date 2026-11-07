# SIGUDANG

Sistem Informasi Manajemen Inventaris Gudang berbasis web. Proyek ini mempertahankan backend Node.js + Express dari proyek awal dan menambahkan frontend sederhana, Audit Log, dashboard, laporan, soft delete, snapshot harga transaksi, serta dukungan MySQL dan PostgreSQL.

## Kebutuhan
- Node.js 18 atau lebih baru (disarankan Node.js 20/22).
- MySQL 8+ / Laragon untuk lokal, atau Supabase PostgreSQL.
- VS Code Live Server untuk menjalankan frontend.

## 1. Siapkan database
Pilih salah satu:
- MySQL lokal: jalankan `database/script-mysql.sql` melalui phpMyAdmin/HeidiSQL.
- Supabase: buka SQL Editor dan jalankan `database/script-supabase.sql`.

Kedua script membuat struktur kosong. Data barang dan supplier memang tidak disediakan. Jika database MySQL lama sudah berisi empat tabel awal, backup terlebih dahulu lalu gunakan `database/upgrade-mysql-existing.sql` sebagai migrasi satu kali, bukan menjalankan script fresh di atas tabel lama. Untuk PostgreSQL lama, lihat `database/upgrade-supabase-existing.sql`.

## 2. Jalankan backend
```bash
cd backend
copy .env.example .env
npm install
npm run dev
```
Di Windows PowerShell, `copy .env.example .env` juga dapat digunakan. Isi `.env` sesuai database. Untuk Laragon default:
```env
DB_CLIENT=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=sigudang_db
JWT_SECRET=buat-secret-acak-panjang
```
Untuk Supabase:
```env
DB_CLIENT=postgres
DB_HOST=HOST_DATABASE_SUPABASE
DB_PORT=5432
DB_USER=USER_DATABASE_SUPABASE
DB_PASSWORD=PASSWORD_DATABASE_SUPABASE
DB_NAME=postgres
DB_SSL=true
JWT_SECRET=buat-secret-acak-panjang
```
Gunakan detail koneksi PostgreSQL dari Supabase Dashboard > Connect. Jangan memakai anon key/service role key sebagai password database. Untuk jaringan yang memerlukan pooler, gunakan host/port/user pooler yang diberikan Supabase.

Backend aktif di `http://localhost:5000`. Tes cepat: buka alamat tersebut dan pastikan respons JSON menyatakan API berjalan.

## 3. Buat Admin pertama
Buka frontend melalui Live Server. Jika tabel pengguna masih kosong, halaman akan menampilkan formulir pembuatan Admin pertama. Buat username, nama lengkap, dan password sendiri. Setelah itu login. Endpoint setup hanya dapat membuat akun ketika tabel pengguna masih kosong.

## 4. Jalankan frontend
Buka folder `frontend` di VS Code, klik kanan `index.html`, lalu pilih **Open with Live Server**. Default Live Server `http://127.0.0.1:5500` sudah diizinkan oleh konfigurasi contoh backend. Jika port berbeda, sesuaikan `FRONTEND_ORIGIN` pada `.env`.

Jika backend di-hosting, ubah konstanta `API_BASE` di `frontend/js/app.js` menjadi URL backend yang sudah dideploy.

## Hak akses
- Admin: kelola barang, supplier, pengguna, lihat Audit Log, laporan keuangan, dan melakukan transaksi.
- Pegawai: melihat barang, melakukan transaksi, melihat laporan operasional. Tidak dapat menambah/mengedit/menghapus barang atau melihat data harga modal dan keuntungan.
- Audit Log mencatat Tambah, Edit, Hapus, dan Transaksi. Login/logout tidak dicatat.

## Catatan
- Penghapusan master data memakai soft delete (`status_aktif=0`), bukan menghapus baris secara permanen.
- Admin dapat memilih **Tampilkan data nonaktif** di halaman Data Barang atau Supplier, lalu menekan **Aktifkan kembali** pada baris yang dipulihkan.
- Di halaman Pengguna, akun nonaktif tetap terlihat dan dapat diaktifkan kembali. Akun yang dinonaktifkan tidak dapat login; token aktifnya juga ditolak pada permintaan API berikutnya.
- Supplier yang dinonaktifkan tidak menonaktifkan barang yang sudah terhubung.
- Transaksi menyimpan snapshot harga beli dan jual saat transaksi dibuat.
- Omzet dan keuntungan kotor hanya dihitung dari transaksi keluar berketerangan `Terjual`.
- Ekspor laporan pada frontend tersedia sebagai CSV. Tombol Cetak / Simpan PDF hanya mencetak isi laporan; tombol aksi tidak ikut masuk ke halaman cetak.
- Jangan commit `.env`, password database, JWT secret, atau kredensial Supabase ke GitHub.
- Jalankan `npm test` dari folder `backend` untuk smoke test. Tes ini tidak menggantikan uji integrasi dengan database MySQL/Supabase aktif.


Backend telah direstrukturisasi agar mengikuti susunan proyek SIGUDANG sebelumnya: `controllers/`, `models/`, `routes/`, `middlewares/`, dan `config/`. Penjelasan lengkap ada di `backend/README.md`.
# sigudang
