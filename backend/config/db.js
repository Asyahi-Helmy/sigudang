const mysql = require('mysql2/promise');
const client = (process.env.DB_CLIENT || 'mysql').toLowerCase();
let pool;
if (client === 'mysql') {
  pool = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'sigudang_db',
    waitForConnections: true, connectionLimit: 10, queueLimit: 0,
    timezone: 'Z'
  });
} else if (client === 'postgres') {
  const { Pool } = require('pg');
  pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'postgres',
    ssl: String(process.env.DB_SSL).toLowerCase() === 'true'
      ? {
          rejectUnauthorized: String(process.env.DB_SSL_REJECT_UNAUTHORIZED).toLowerCase() === 'true',
          ...(process.env.DB_SSL_CA ? { ca: process.env.DB_SSL_CA.replace(/\\n/g, '\n') } : {})
        }
      : undefined,
    max: Number(process.env.DB_POOL_MAX || 1),
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 10000
  });
} else {
  throw new Error('DB_CLIENT harus mysql atau postgres.');
}

function sql(text) {
  if (client !== 'postgres') return text;
  let i = 0;
  return text.replace(/\?/g, () => `$${++i}`);
}
async function query(text, params = [], executor = pool) {
  if (client === 'mysql') {
    const [rows] = await executor.execute(text, params);
    if (Array.isArray(rows)) return { rows, insertId: null, affectedRows: rows.length };
    return { rows: [], insertId: rows.insertId, affectedRows: rows.affectedRows };
  }
  let pgText = text;
  if (/^\s*INSERT\s+INTO\s+t_(user|supplier|audit_log|transaksi)\b/i.test(text) && !/RETURNING/i.test(text)) {
    const table = text.match(/INTO\s+(t_\w+)/i)[1];
    const pk = {t_user:'id_user',t_supplier:'id_supplier',t_audit_log:'id_log',t_transaksi:'id_transaksi'}[table];
    pgText = `${text} RETURNING ${pk}`;
  }
  const result = await executor.query(sql(pgText), params);
  return { rows: result.rows, insertId: result.rows[0] ? Object.values(result.rows[0])[0] : null, affectedRows: result.rowCount };
}
async function transaction(callback) {
  if (client === 'mysql') {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const result = await callback((q,p=[]) => query(q,p,conn));
      await conn.commit();
      return result;
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally { conn.release(); }
  }
  const conn = await pool.connect();
  try {
    await conn.query('BEGIN');
    const result = await callback((q,p=[]) => query(q,p,conn));
    await conn.query('COMMIT');
    return result;
  } catch (e) {
    await conn.query('ROLLBACK');
    throw e;
  } finally { conn.release(); }
}
async function ping() {
  if (client === 'mysql') await pool.query('SELECT 1');
  else await pool.query('SELECT 1');
}
module.exports = { query, transaction, ping, pool, client };
