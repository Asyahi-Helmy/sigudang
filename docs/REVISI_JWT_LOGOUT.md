# Revisi JWT dan Logout SIGUDANG

## Perilaku sesi

- JWT tetap memiliki masa berlaku maksimal dari `JWT_EXPIRES_IN`; default aplikasi adalah `8h`.
- Setiap login menghasilkan `jti` unik dan satu baris pada tabel `t_sesi`.
- Middleware memeriksa tanda tangan JWT, `exp`, `token_version`, status akun, dan status sesi di database.
- Logout memanggil `POST /api/auth/logout` dan mencabut `jti` dari browser/perangkat tersebut saja.
- Jika permintaan logout gagal karena jaringan/server, frontend tetap menghapus token lokal, tetapi pencabutan server belum dapat dipastikan. JWT yang masih valid tetap dibatasi oleh waktu kedaluwarsa.
- Perubahan password/role menaikkan `token_version`, sehingga token lama akun tersebut tidak berlaku.
- Penonaktifan akun juga menaikkan `token_version`; token lama tetap tidak berlaku saat akun diaktifkan kembali.

## Database

Jalankan `database/script-supabase.sql` pada project Supabase baru/kosong. Script membuat tabel `t_sesi` dan memperbaiki sintaks kolom `token_version`.

Untuk pengembangan lokal, `database/script-mysql.sql` juga sudah disesuaikan.

**Penting:** `CREATE TABLE IF NOT EXISTS` tidak mengubah tabel yang sudah telanjur dibuat. Gunakan database baru/kosong untuk setup ulang, atau siapkan migrasi terpisah setelah backup database lama.

## Pemeriksaan yang dilakukan

- Pemeriksaan sintaks Node.js pada seluruh file JavaScript di `backend/` dan `frontend/`: lulus.
- Uji integrasi login/logout terhadap database Supabase/MySQL belum dijalankan dari paket ini. Jalankan setelah skema baru dan environment variable database tersedia.

## Revisi tambahan sebelum deployment

- Rate limiter production menggunakan tabel `t_rate_limit`, bukan `Map` per instance. Key klien berupa hash scope + IP; data lama dibersihkan berkala. Development/test tetap menggunakan penyimpanan memori lokal.
- Aksi edit/nonaktifkan/aktifkan barang menggunakan `data-*` dan event listener, bukan menyisipkan ID barang ke inline JavaScript. API juga membatasi kode barang ke 1-20 karakter alfanumerik, underscore, atau tanda hubung.
- Konfigurasi Vercel diseragamkan menggunakan dua Services: static frontend dan Express backend.
- Konfigurasi production memvalidasi environment penting dan mewajibkan koneksi PostgreSQL menggunakan TLS.
