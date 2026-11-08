require('dotenv').config();

function validateProductionEnvironment() {
  if (process.env.NODE_ENV !== 'production') return;

  const required = ['DB_CLIENT', 'DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'DB_NAME', 'JWT_SECRET'];
  const missing = required.filter(key => !String(process.env[key] || '').trim());
  if (missing.length) {
    throw new Error(`Environment production belum lengkap: ${missing.join(', ')}`);
  }

  if (String(process.env.JWT_SECRET).length < 32) {
    throw new Error('JWT_SECRET production harus minimal 32 karakter.');
  }

  if (String(process.env.DB_CLIENT).toLowerCase() === 'postgres' && String(process.env.DB_SSL).toLowerCase() !== 'true') {
    throw new Error('DB_SSL=true wajib untuk koneksi PostgreSQL production.');
  }
}

validateProductionEnvironment();

const express = require('express');
const app = express();

// Membaca alamat IP pengunjung dari proxy Vercel.
app.set('trust proxy', 1);

const db = require('./config/db'); const configureApp = require('./config/app'); const { ok, fail, handleError } = require('./utils/response');
configureApp(app);
app.get('/api', (req, res) => ok(res, { service: 'SIGUDANG API', database: db.client }, 'API SIGUDANG berjalan.'));
app.get('/api/health', async (req, res, next) => { try { await db.ping(); ok(res, { database: db.client, status: 'connected' }); } catch (e) { next(e); } });
app.use('/api/setup', require('./routes/setupRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/suppliers', require('./routes/supplierRoutes'));
app.use('/api/barang', require('./routes/barangRoutes'));
app.use('/api/transaksi', require('./routes/transaksiRoutes'));
app.use('/api/audit-log', require('./routes/auditLogRoutes'));
app.use('/api', require('./routes/dashboardRoutes'));

// Saat development, Express juga dapat menyajikan frontend agar mudah diuji lokal.
// Pada Vercel production, frontend adalah service statis terpisah di root repo.
if (process.env.NODE_ENV !== 'production') {
  const path = require('path');
  const frontendPath = path.join(__dirname, '..', 'frontend');
  app.use(express.static(frontendPath, { index: false, maxAge: 0 }));
  app.get('/', (req, res, next) => res.sendFile(path.join(frontendPath, 'index.html'), err => err && next(err)));
}

app.use((req, res) => fail(res, 404, 'Endpoint API tidak ditemukan.'));
app.use(handleError);
if (require.main === module) { if (!process.env.JWT_SECRET || process.env.JWT_SECRET.includes('GANTI_')) { console.error('Isi JWT_SECRET pada file .env sebelum menjalankan backend.'); process.exit(1); } const port = process.env.PORT || 5000; app.listen(port, () => console.log(`SIGUDANG API aktif di http://localhost:${port} (DB: ${db.client})`)); }
module.exports = app;
