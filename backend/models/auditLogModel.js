const { query } = require('./baseModel');
exports.list = () => query('SELECT * FROM t_audit_log ORDER BY tanggal_aktivitas DESC LIMIT 500');
exports.write = (q, user, activity, description) => q('INSERT INTO t_audit_log (id_user,nama_pengguna,aktivitas,deskripsi,tanggal_aktivitas) VALUES (?,?,?,?,CURRENT_TIMESTAMP)',[user.id_user,user.nama_lengkap,activity,description]);
