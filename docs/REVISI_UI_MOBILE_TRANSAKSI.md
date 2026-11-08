# Revisi UI Mobile, Status Stok, dan Ringkasan Transaksi

Tanggal: 8 November 2026

## 1. Navigasi mobile
- Navigasi horizontal pada layar kecil dihapus.
- Sidebar kiri digunakan pada desktop dan mobile.
- Pada mobile, sidebar dibuka melalui tombol hamburger di header.
- Sidebar dapat ditutup melalui tombol X, memilih menu, atau menekan backdrop.
- Profil pengguna dan tombol Keluar akun tetap berada di bagian bawah sidebar sehingga dapat diakses dari perangkat mobile.

## 2. Status persediaan
- Stok = 0: **Habis**.
- Stok lebih dari 0 dan kurang dari atau sama dengan stok minimum: **Menipis**.
- Stok di atas stok minimum: **Tersedia**.
- Dashboard memisahkan jumlah stok habis dan stok menipis.
- Tabel Data Barang menampilkan status stok secara eksplisit.

## 3. Satuan
- Satuan tetap berupa input teks bebas, bukan dropdown dengan daftar terbatas.
- Satuan ditampilkan pada jumlah stok dan jumlah transaksi.

## 4. Ringkasan transaksi
- Form transaksi menampilkan stok sebelum, jumlah masuk/keluar, dan perkiraan stok setelah transaksi.
- Admin mendapatkan pratinjau nominal berdasarkan snapshot harga transaksi:
  - Barang masuk: harga beli x jumlah.
  - Barang keluar dengan alasan Terjual: harga jual x jumlah (total penjualan).
  - Barang keluar dengan alasan Rusak atau Expired: harga beli x jumlah (estimasi nilai barang).
- Nilai transaksi ditampilkan pada riwayat transaksi dan laporan untuk Admin.
- Ekspor CSV untuk Admin menyertakan kolom nilai transaksi.
- Pegawai tetap melihat ringkasan kuantitas/stok tanpa membuka informasi harga pokok atau nilai biaya.

## 5. Catatan perhitungan
Nilai transaksi bukan otomatis keuntungan. Total penjualan adalah omzet kotor; keuntungan kotor dihitung terpisah dan belum dikurangi biaya operasional. Nilai Rusak/Expired merupakan estimasi nilai berdasarkan harga beli yang tersimpan pada snapshot transaksi.

## 6. Pemeriksaan yang dilakukan
- `node --check` pada seluruh JavaScript frontend/backend dan server: lulus.
- `backend/tests/rateLimitMiddleware.test.js` dan `backend/tests/sourceIntegrity.test.js`: 10/10 lulus.
- Pemeriksaan source untuk sidebar mobile, tombol logout, status stok, dan ringkasan transaksi: lulus.
- Seluruh `npm test` belum dapat dinyatakan lulus karena tes API smoke memerlukan dependency `dotenv` yang belum terpasang pada lingkungan pemeriksaan. Tes API/integrasi langsung ke Supabase/Vercel belum dilakukan.
