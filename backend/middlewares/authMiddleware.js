const jwt = require('jsonwebtoken');
const { query } = require('../models/baseModel');
const { fail } = require('../utils/response');

async function authenticate(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return fail(res, 401, 'Token autentikasi tidak ditemukan.');

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const rows = await query(
      'SELECT id_user, username, nama_lengkap, role FROM t_user WHERE id_user=? AND status_aktif=1',
      [payload.id_user]
    );
    if (!rows[0]) return fail(res, 401, 'Akun sudah dinonaktifkan. Hubungi Admin untuk mengaktifkannya kembali.');
    req.user = rows[0];
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError' || error.name === 'NotBeforeError') {
      return fail(res, 403, 'Token tidak valid atau kedaluwarsa.');
    }
    next(error);
  }
}

function adminOnly(req, res, next) {
  return req.user?.role === 'Admin' ? next() : fail(res, 403, 'Fitur ini hanya dapat diakses Admin.');
}

module.exports = { authenticate, adminOnly };
