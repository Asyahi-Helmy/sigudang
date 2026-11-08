const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');

test('Vercel configuration defines frontend and backend Services with API-first routing', () => {
  const config = JSON.parse(read('vercel.json'));
  assert.equal(config.services.frontend.root, 'frontend/');
  assert.equal(config.services.backend.root, 'backend/');
  assert.equal(config.services.backend.entrypoint, 'server.js');
  assert.deepEqual(config.rewrites[0].destination, { service: 'backend' });
  assert.deepEqual(config.rewrites.at(-1).destination, { service: 'frontend' });
});

test('logout button calls the POST endpoint and backend route requires authentication', () => {
  const frontend = read('frontend/js/app.js');
  const routes = read('backend/routes/authRoutes.js');
  assert.match(frontend, /api\('\/auth\/logout',\s*\{\s*method:\s*'POST'\s*\}\)/);
  assert.match(routes, /router\.post\('\/logout',\s*authenticate,\s*c\.logout\)/);
});

test('barang row actions do not interpolate item IDs into inline JavaScript', () => {
  const frontend = read('frontend/js/app.js');
  assert.match(frontend, /data-barang-action="edit" data-id="\$\{esc\(b\.id_barang\)\}"/);
  assert.match(frontend, /querySelectorAll\('\[data-barang-action\]'\)/);
  assert.doesNotMatch(frontend, /onclick="editBarang\('\$\{esc\(b\.id_barang\)\}'\)"/);
});

test('both database scripts define session and shared rate-limit tables', () => {
  for (const file of ['database/script-mysql.sql', 'database/script-supabase.sql']) {
    const sql = read(file);
    assert.match(sql, /CREATE TABLE IF NOT EXISTS\s+(?:public\.)?t_sesi/i);
    assert.match(sql, /CREATE TABLE IF NOT EXISTS\s+(?:public\.)?t_rate_limit/i);
  }
});

test('production uses shared database rate limiting and verifies PostgreSQL TLS by default', () => {
  const limiter = read('backend/middlewares/rateLimitMiddleware.js');
  const database = read('backend/config/db.js');
  assert.match(limiter, /process\.env\.NODE_ENV === 'production'/);
  assert.match(limiter, /ON CONFLICT \(id_key\)/);
  assert.match(limiter, /ON DUPLICATE KEY UPDATE/);
  assert.match(database, /rejectUnauthorized: String\(process\.env\.DB_SSL_REJECT_UNAUTHORIZED\)\.toLowerCase\(\) === 'true'/);
});

test('JWT lifetime keeps the eight-hour default and production validates its secret', () => {
  const auth = read('backend/controllers/authController.js');
  const server = read('backend/server.js');
  assert.match(auth, /process\.env\.JWT_EXPIRES_IN \|\| '8h'/);
  assert.match(server, /JWT_SECRET production harus minimal 32 karakter/);
});
