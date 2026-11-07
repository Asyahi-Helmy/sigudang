# Deployment SIGUDANG

## GitHub Public
1. Pastikan `.env` tidak ikut di repository. `.gitignore` sudah mengecualikannya.
2. Jangan mengunggah password database, JWT secret, atau Supabase credentials.
3. Commit folder `backend`, `frontend`, `database`, dan dokumentasi.

## Backend di Render
1. Buat Web Service dari repository GitHub.
2. Root Directory: `backend`.
3. Build Command: `npm install`.
4. Start Command: `npm start`.
5. Environment Variables: `NODE_ENV=production`, `DB_CLIENT=postgres`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`, `JWT_SECRET`, `JWT_EXPIRES_IN=8h`, dan `FRONTEND_ORIGIN=https://DOMAIN-VERCEL`.
6. Jalankan `database/script-supabase.sql` di Supabase sebelum backend pertama kali diakses.

## Frontend di Vercel
1. Import repository yang sama.
2. Set Root Directory ke `frontend`.
3. Framework Preset: Other.
4. Build Command kosong; Output Directory `.`.
5. Sebelum deploy, ubah `API_BASE` di `frontend/js/app.js` menjadi URL backend Render + `/api`.
6. Tambahkan domain Vercel ke `FRONTEND_ORIGIN` di Render lalu redeploy backend.

## Penting
- Gunakan koneksi PostgreSQL dari Supabase Dashboard > Connect.
- Jangan pernah memasukkan service_role key ke frontend.
- Pastikan `JWT_SECRET` kuat dan berbeda dari contoh.
- Uji setup Admin pertama, login, transaksi, Audit Log, dan hak akses setelah deployment.
