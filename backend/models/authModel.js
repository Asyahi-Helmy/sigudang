const { query, execute } = require('./baseModel');
exports.countUsers = async () => Number((await query('SELECT COUNT(*) AS total FROM t_user'))[0].total);
exports.findActiveByUsername = async username => (await query('SELECT * FROM t_user WHERE username=? AND status_aktif=1', [username]))[0];
exports.createFirstAdmin = (username, password, name) => execute("INSERT INTO t_user (username,password,nama_lengkap,role,status_aktif) VALUES (?,?,?,'Admin',1)", [username,password,name]);
