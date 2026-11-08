const crypto = require('crypto');
function getDb() {
  return require('../config/db');
}

// Development/test memakai Map agar aplikasi tetap mudah dijalankan lokal.
// Production memakai tabel database supaya hitungan dibagi antar-instance Vercel.
let lastCleanupAt = 0;

function consumeMemory(store, key, windowMs) {
  const now = Date.now();
  let record = store.get(key);

  if (!record || now >= record.resetAt) {
    record = { count: 0, resetAt: now + windowMs };
  }

  record.count += 1;
  store.set(key, record);

  if (store.size > 10000) {
    for (const [storedKey, item] of store) {
      if (now >= item.resetAt) store.delete(storedKey);
    }
  }

  return record;
}

async function cleanupSharedStore() {
  const db = getDb();
  const now = Date.now();
  if (now - lastCleanupAt < 60 * 60 * 1000) return;
  lastCleanupAt = now;

  if (db.client === 'postgres') {
    await db.query(
      "DELETE FROM t_rate_limit WHERE window_started_at < CURRENT_TIMESTAMP - INTERVAL '2 days'"
    );
  } else {
    await db.query(
      'DELETE FROM t_rate_limit WHERE window_started_at < DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 2 DAY)'
    );
  }
}

async function consumeShared(key, windowMs) {
  const db = getDb();
  if (db.client === 'postgres') {
    await db.query(
      `INSERT INTO t_rate_limit (id_key, window_started_at, attempt_count)
       VALUES (?, CURRENT_TIMESTAMP, 1)
       ON CONFLICT (id_key) DO UPDATE SET
         attempt_count = CASE
           WHEN t_rate_limit.window_started_at <= CURRENT_TIMESTAMP - (? * INTERVAL '1 millisecond') THEN 1
           ELSE t_rate_limit.attempt_count + 1
         END,
         window_started_at = CASE
           WHEN t_rate_limit.window_started_at <= CURRENT_TIMESTAMP - (? * INTERVAL '1 millisecond') THEN CURRENT_TIMESTAMP
           ELSE t_rate_limit.window_started_at
         END`,
      [key, windowMs, windowMs]
    );

    const result = await db.query(
      `SELECT attempt_count,
              EXTRACT(EPOCH FROM (window_started_at + (? * INTERVAL '1 millisecond')))::BIGINT AS reset_at
       FROM t_rate_limit WHERE id_key = ?`,
      [windowMs, key]
    );

    if (!result.rows[0]) throw new Error('Data rate limit tidak ditemukan setelah disimpan.');
    return {
      count: Number(result.rows[0].attempt_count),
      resetAt: Number(result.rows[0].reset_at) * 1000
    };
  }

  await db.query(
    `INSERT INTO t_rate_limit (id_key, window_started_at, attempt_count)
     VALUES (?, CURRENT_TIMESTAMP, 1)
     ON DUPLICATE KEY UPDATE
       attempt_count = IF(
         window_started_at <= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL ? MICROSECOND),
         1,
         attempt_count + 1
       ),
       window_started_at = IF(
         window_started_at <= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL ? MICROSECOND),
         CURRENT_TIMESTAMP,
         window_started_at
       )`,
    [key, windowMs * 1000, windowMs * 1000]
  );

  const result = await db.query(
    `SELECT attempt_count,
            UNIX_TIMESTAMP(DATE_ADD(window_started_at, INTERVAL ? MICROSECOND)) AS reset_at
     FROM t_rate_limit WHERE id_key = ?`,
    [windowMs * 1000, key]
  );

  if (!result.rows[0]) throw new Error('Data rate limit tidak ditemukan setelah disimpan.');
  return {
    count: Number(result.rows[0].attempt_count),
    resetAt: Number(result.rows[0].reset_at) * 1000
  };
}

function createRateLimiter({ windowMs, maxAttempts, message, scope = 'default' }) {
  const memoryStore = new Map();

  return async (req, res, next) => {
    try {
      const ip = req.ip || req.socket?.remoteAddress || 'unknown';
      // IP di-hash agar alamat IP asli tidak disimpan dalam tabel pembatasan.
      const key = crypto.createHash('sha256').update(`${scope}:${ip}`).digest('hex');
      let record;

      if (process.env.NODE_ENV === 'production') {
        record = await consumeShared(key, windowMs);
        await cleanupSharedStore();
      } else {
        record = consumeMemory(memoryStore, key, windowMs);
      }

      const remaining = Math.max(0, maxAttempts - record.count);
      res.setHeader('RateLimit-Limit', maxAttempts);
      res.setHeader('RateLimit-Remaining', remaining);
      res.setHeader('RateLimit-Reset', Math.ceil(record.resetAt / 1000));

      if (record.count > maxAttempts) {
        res.setHeader('Retry-After', Math.max(1, Math.ceil((record.resetAt - Date.now()) / 1000)));
        return res.status(429).json({ success: false, message });
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}

const loginRateLimit = createRateLimiter({
  scope: 'login',
  windowMs: 15 * 60 * 1000,
  maxAttempts: 10,
  message: 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.'
});

const setupRateLimit = createRateLimiter({
  scope: 'setup',
  windowMs: 60 * 60 * 1000,
  maxAttempts: 3,
  message: 'Terlalu banyak percobaan setup Admin. Coba lagi dalam 1 jam.'
});

module.exports = { loginRateLimit, setupRateLimit, createRateLimiter };
