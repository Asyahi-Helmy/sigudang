# Database SIGUDANG

- `script-mysql.sql`: skema baru untuk MySQL 8+ / Laragon.
- `script-supabase.sql`: skema baru untuk Supabase PostgreSQL.
- `t_sesi`: menyimpan sesi login per browser/perangkat agar logout dapat mencabut token yang sedang digunakan.

## Membuat database baru

Untuk Supabase, buat project/database baru yang kosong, buka **SQL Editor**, lalu jalankan seluruh `script-supabase.sql`.

Untuk MySQL, jalankan seluruh `script-mysql.sql` pada Laragon.

Script menggunakan `CREATE TABLE IF NOT EXISTS`. Perintah ini membuat tabel yang belum ada, tetapi **tidak mengubah struktur tabel lama**. Karena itu, gunakan database baru/kosong atau lakukan backup dan migrasi terencana sebelum menjalankannya pada database yang sudah berisi data.

JWT tetap memiliki masa berlaku maksimal sesuai `JWT_EXPIRES_IN` (default `8h`). Logout mencabut sesi browser/perangkat yang sedang digunakan. Perubahan password/role dan penonaktifan akun juga mengganti `token_version`, sehingga sesi lama akun tersebut tidak dapat digunakan lagi.

Catatan skema terbaru: script MySQL dan Supabase juga membuat `t_sesi` untuk pencabutan sesi saat logout dan `t_rate_limit` untuk pembatasan percobaan login/setup lintas-instance pada production. Jalankan script lengkap pada database baru/kosong.
