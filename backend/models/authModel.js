const { query, execute } = require('./baseModel');

exports.countUsers = async () =>
  Number((await query('SELECT COUNT(*) AS total FROM t_user'))[0].total);

exports.findActiveByUsername = async username =>
  (await query(
    'SELECT * FROM t_user WHERE username = ? AND status_aktif = 1',
    [username]
  ))[0];

exports.createFirstAdmin = (username, password, name) =>
  execute(
    "INSERT INTO t_user (username, password, nama_lengkap, role, status_aktif) VALUES (?, ?, ?, 'Admin', 1)",
    [username, password, name]
  );

// Hapus sesi yang sudah kedaluwarsa atau telah dicabut agar tabel sesi tidak
// terus menyimpan sesi lama setiap kali ada login baru.
exports.cleanupSessions = () =>
  execute(
    'DELETE FROM t_sesi WHERE expires_at <= CURRENT_TIMESTAMP OR revoked_at IS NOT NULL'
  );

exports.createSession = (sessionId, userId, expiresAt) =>
  execute(
    'INSERT INTO t_sesi (id_sesi, id_user, expires_at) VALUES (?, ?, ?)',
    [sessionId, userId, expiresAt]
  );

exports.revokeSession = (sessionId, userId) =>
  execute(
    `UPDATE t_sesi
     SET revoked_at = CURRENT_TIMESTAMP
     WHERE id_sesi = ? AND id_user = ? AND revoked_at IS NULL`,
    [sessionId, userId]
  );
