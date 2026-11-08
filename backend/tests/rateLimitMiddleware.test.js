const test = require('node:test');
const assert = require('node:assert/strict');
process.env.NODE_ENV = 'test';
const { createRateLimiter } = require('../middlewares/rateLimitMiddleware');

function invoke(middleware, ip) {
  const headers = {};
  const response = {
    statusCode: 200,
    body: null,
    setHeader(name, value) { headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
  let nextCalled = false;

  return Promise.resolve(middleware(
    { ip, socket: { remoteAddress: ip } },
    response,
    error => {
      if (error) throw error;
      nextCalled = true;
    }
  )).then(() => ({ response, headers, nextCalled }));
}

test('rate limiter allows configured attempts then returns 429', async () => {
  const limiter = createRateLimiter({
    scope: 'unit-test-login',
    windowMs: 60_000,
    maxAttempts: 2,
    message: 'Terlalu banyak percobaan.'
  });

  const first = await invoke(limiter, '192.0.2.10');
  const second = await invoke(limiter, '192.0.2.10');
  const third = await invoke(limiter, '192.0.2.10');

  assert.equal(first.nextCalled, true);
  assert.equal(second.nextCalled, true);
  assert.equal(third.nextCalled, false);
  assert.equal(third.response.statusCode, 429);
  assert.match(third.response.body.message, /Terlalu banyak/);
  assert.equal(third.headers['RateLimit-Remaining'], 0);
  assert.ok(Number(third.headers['Retry-After']) > 0);
});

test('rate limiter tracks separate client IPs independently', async () => {
  const limiter = createRateLimiter({
    scope: 'unit-test-independent-ip',
    windowMs: 60_000,
    maxAttempts: 1,
    message: 'Terlalu banyak percobaan.'
  });

  const firstIp = await invoke(limiter, '192.0.2.11');
  const secondIp = await invoke(limiter, '192.0.2.12');
  const repeatFirstIp = await invoke(limiter, '192.0.2.11');

  assert.equal(firstIp.nextCalled, true);
  assert.equal(secondIp.nextCalled, true);
  assert.equal(repeatFirstIp.response.statusCode, 429);
});

test('production PostgreSQL rate limit uses the shared database table', async () => {
  const dbPath = require.resolve('../config/db');
  const previousModule = require.cache[dbPath];
  const previousEnvironment = process.env.NODE_ENV;
  const calls = [];
  const fakeDb = {
    client: 'postgres',
    async query(sql, params) {
      calls.push({ sql, params });
      if (/SELECT attempt_count/i.test(sql)) {
        return { rows: [{ attempt_count: 2, reset_at: Math.ceil(Date.now() / 1000) + 60 }] };
      }
      return { rows: [] };
    }
  };

  require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: fakeDb };
  process.env.NODE_ENV = 'production';
  try {
    const limiter = createRateLimiter({
      scope: 'unit-test-production-pg',
      windowMs: 60_000,
      maxAttempts: 1,
      message: 'Batas tercapai.'
    });
    const result = await invoke(limiter, '192.0.2.20');

    assert.equal(result.response.statusCode, 429);
    assert.ok(calls.some(call => /ON CONFLICT \(id_key\)/i.test(call.sql)));
    assert.ok(calls.some(call => /DELETE FROM t_rate_limit/i.test(call.sql)));
    assert.ok(calls.every(call => !call.params?.some(value => value === '192.0.2.20')));
  } finally {
    process.env.NODE_ENV = previousEnvironment;
    if (previousModule) require.cache[dbPath] = previousModule;
    else delete require.cache[dbPath];
  }
});

test('production MySQL rate limit uses atomic upsert', async () => {
  const dbPath = require.resolve('../config/db');
  const previousModule = require.cache[dbPath];
  const previousEnvironment = process.env.NODE_ENV;
  const calls = [];
  const fakeDb = {
    client: 'mysql',
    async query(sql, params) {
      calls.push({ sql, params });
      if (/SELECT attempt_count/i.test(sql)) {
        return { rows: [{ attempt_count: 1, reset_at: Math.ceil(Date.now() / 1000) + 60 }] };
      }
      return { rows: [] };
    }
  };

  require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: fakeDb };
  process.env.NODE_ENV = 'production';
  try {
    const limiter = createRateLimiter({
      scope: 'unit-test-production-mysql',
      windowMs: 60_000,
      maxAttempts: 2,
      message: 'Batas tercapai.'
    });
    const result = await invoke(limiter, '192.0.2.21');

    assert.equal(result.nextCalled, true);
    assert.ok(calls.some(call => /ON DUPLICATE KEY UPDATE/i.test(call.sql)));
  } finally {
    process.env.NODE_ENV = previousEnvironment;
    if (previousModule) require.cache[dbPath] = previousModule;
    else delete require.cache[dbPath];
  }
});
