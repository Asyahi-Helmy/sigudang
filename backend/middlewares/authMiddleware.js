
const jwt = require('jsonwebtoken');
const { query } = require('../models/baseModel');
const { fail } = require('../utils/response');

async function authenticate(req, res, next) {
  const authorization = req.headers.authorization || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return fail(res, 401, 'Token autentikasi tidak ditemukan.');
  }

  try {
    const payload = jwt.verify(match[1], process.env.JWT_SECRET, {
      algorithms: ['HS256']
    });

    if (!payload.id_user || !Number.isInteger(payload.token_version)) {
      return fail(res, 401, 'Token tidak valid. Silakan login kembali.');
    }

    const rows = await query(
      `SELECT id_user, username, nama_lengkap, role, token_version
       FROM t_user
       WHERE id_user = ? AND status_aktif = 1`,
      [payload.id_user]
    );

    const user = rows[0];

    if (!user) {
      return fail(res, 401, 'Akun tidak aktif atau tidak ditemukan.');
    }

    if (Number(user.token_version) !== payload.token_version) {
      return fail(res, 401, 'Sesi telah diperbarui. Silakan login kembali.');
    }

    req.user = {
      id_user: user.id_user,
      username: user.username,
      nama_lengkap: user.nama_lengkap,
      role: user.role
    };

    next();
  } catch (error) {
    if ([
      'JsonWebTokenError',
      'TokenExpiredError',
      'NotBeforeError'
    ].includes(error.name)) {
      return fail(res, 401, 'Token tidak valid atau kedaluwarsa.');
    }

    next(error);
  }
}

function adminOnly(req, res, next) {
  return req.user?.role === 'Admin'
    ? next()
    : fail(res, 403, 'Fitur ini hanya dapat diakses Admin.');
}

module.exports = { authenticate, adminOnly };
