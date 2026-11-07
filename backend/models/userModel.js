const { query, execute } = require('./baseModel');

exports.list = () => query(
  'SELECT id_user, username, nama_lengkap, role, status_aktif FROM t_user ORDER BY id_user DESC'
);
exports.findActive = async id => (await query(
  'SELECT * FROM t_user WHERE id_user=? AND status_aktif=1', [id]
))[0];
exports.findAny = async id => (await query(
  'SELECT * FROM t_user WHERE id_user=?', [id]
))[0];
exports.countActiveAdmins = async () => {
  const rows = await query("SELECT COUNT(*) AS total FROM t_user WHERE role='Admin' AND status_aktif=1");
  return Number(rows[0]?.total || 0);
};
exports.create = (d, hash) => execute(
  'INSERT INTO t_user (username,password,nama_lengkap,role,status_aktif) VALUES (?,?,?,?,1)',
  [d.username, hash, d.nama_lengkap, d.role]
);
