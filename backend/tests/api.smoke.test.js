const test = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';
const app = require('../server');

let server;
let base;

test.before(async () => {
  server = app.listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (server) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});

test('frontend entrypoint serves the application', async () => {
  const response = await fetch(`${base}/`);
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /SIGUDANG|<html/i);
});

test('API root endpoint is available without database access', async () => {
  const response = await fetch(`${base}/api`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.success, true);
});

test('protected GET routes reject requests without a token', async () => {
  for (const path of [
    '/api/barang',
    '/api/suppliers',
    '/api/transaksi',
    '/api/audit-log',
    '/api/users'
  ]) {
    const response = await fetch(`${base}${path}`);
    assert.equal(response.status, 401, path);
  }
});

test('logout endpoint uses POST and rejects requests without a token', async () => {
  const response = await fetch(`${base}/api/auth/logout`, { method: 'POST' });
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.match(body.message, /token/i);
});

test('user creation and restore endpoints are mounted and protected', async () => {
  const requests = [
    ['/api/users', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({}) }],
    ['/api/users/1/activate', { method: 'PATCH' }],
    ['/api/barang/BRG-1/activate', { method: 'PATCH' }],
    ['/api/suppliers/1/activate', { method: 'PATCH' }]
  ];

  for (const [path, options] of requests) {
    const response = await fetch(`${base}${path}`, options);
    assert.equal(response.status, 401, path);
  }
});

test('barang mutations require authentication before validation', async () => {
  const response = await fetch(`${base}/api/barang`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id_barang: `"><script>alert(1)</script>` })
  });
  assert.equal(response.status, 401);
});

test('unknown route returns 404', async () => {
  const response = await fetch(`${base}/missing`);
  assert.equal(response.status, 404);
});

test('empty login is rejected by validation', async () => {
  const response = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: '', password: '' })
  });
  assert.equal(response.status, 400);
});
