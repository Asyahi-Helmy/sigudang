# Laporan Pengujian Revisi Final SIGUDANG

Tanggal pemeriksaan: 8 November 2026
Sumber proyek: `sigudang-main(2).zip` dari percakapan ini.

## Lulus

- 10 tes unit dan source-integrity: lulus. Termasuk pembatasan login berbasis memori, skenario shared-store PostgreSQL/MySQL dengan database tiruan, pengaturan Vercel Services, alur tombol logout, perbaikan injeksi ID barang pada inline JavaScript, keberadaan tabel database, default JWT 8 jam, dan validasi environment production.
- Pemeriksaan sintaks `node --check` untuk seluruh file JavaScript backend, root server, dan frontend: lulus.
- Parsing JSON untuk `vercel.json`, `package.json`, dan `backend/package.json`: lulus.
- Pemeriksaan struktur source: tidak memasukkan `.env` atau `node_modules` ke paket distribusi.

## Belum dapat dijalankan pada lingkungan pemeriksaan

- Tes API smoke (`backend/tests/api.smoke.test.js`) memerlukan dependency aplikasi Express. Instalasi dependency melalui `npm ci` tidak selesai karena akses ke `registry.npmjs.org` gagal resolusi DNS (`EAI_AGAIN`). Karena itu, tes API penuh tidak diklaim lulus.
- Tes SQL langsung pada Supabase PostgreSQL atau MySQL belum dilakukan karena tidak tersedia kredensial/database aktif.
- Build/deploy aktual melalui Vercel belum dilakukan karena memerlukan akses ke akun dan repository pengguna.

## Cara melanjutkan pengujian setelah mengunduh

Dari root proyek, jalankan:

```bash
npm ci
npm test
```

Setelah mengisi environment variables dan menjalankan `database/script-supabase.sql` pada project Supabase baru, deploy Preview terlebih dahulu dan ikuti checklist di `DEPLOYMENT.md`.
