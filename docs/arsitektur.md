# Ringkasan Arsitektur SIGUDANG

## Alur aplikasi
Browser (frontend HTML/JS) -> REST API Express -> adapter database -> MySQL atau PostgreSQL.

## Modul
- Autentikasi: login, JWT, setup Admin pertama.
- Master data: barang dan supplier.
- Transaksi: validasi stok, snapshot harga, update stok dalam transaksi database.
- Audit Log: catat Tambah/Edit/Hapus/Transaksi.
- Dashboard dan laporan: stok minimum, omzet, keuntungan kotor.
- Pengguna: pengelolaan akun oleh Admin, termasuk penonaktifan dan pengaktifan kembali.
- Pemulihan soft delete: master barang, supplier, dan pengguna dapat diaktifkan kembali oleh Admin; catatan audit pemulihan memakai aktivitas `Edit`.

## Prinsip keamanan
- Password di-hash menggunakan bcrypt.
- Endpoint privat memerlukan JWT.
- Operasi Admin dilindungi middleware role.
- Pegawai tidak menerima kolom harga beli dan ringkasan keuangan dari API.
- Soft delete menggunakan `status_aktif`; tampilan nonaktif difilter dari daftar normal dan dapat dibuka Admin melalui parameter `include_inactive=1`.
- Middleware autentikasi memeriksa status akun di database pada setiap permintaan terlindungi agar token akun nonaktif tidak dapat dipakai kembali.
- Audit Log tidak menyediakan endpoint edit/hapus.
- Rahasia koneksi hanya disimpan di backend `.env`.
