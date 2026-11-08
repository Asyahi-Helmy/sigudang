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

    if (
      !payload.id_user ||
      !Number.isInteger(payload.token_version) ||
      typeof payload.jti !== 'string' ||
      payload.jti.length === 0
    ) {
      return fail(res, 401, 'Token tidak valid. Silakan login kembali.');
    }

    const rows = await query(
      `SELECT u.id_user, u.username, u.nama_lengkap, u.role
       FROM t_user AS u
       INNER JOIN t_sesi AS s ON s.id_user = u.id_user
       WHERE u.id_user = ?
         AND u.status_aktif = 1
         AND u.token_version = ?
         AND s.id_sesi = ?
         AND s.revoked_at IS NULL
         AND s.expires_at > CURRENT_TIMESTAMP`,
      [payload.id_user, payload.token_version, payload.jti]
    );

    const user = rows[0];

    if (!user) {
      return fail(
        res,
        401,
        'Sesi tidak berlaku atau sudah berakhir. Silakan login kembali.'
      );
    }

    req.user = {
      id_user: user.id_user,
      username: user.username,
      nama_lengkap: user.nama_lengkap,
      role: user.role
    };
    req.authSessionId = payload.jti;

    return next();
  } catch (error) {
    if ([
      'JsonWebTokenError',
      'TokenExpiredError',
      'NotBeforeError'
    ].includes(error.name)) {
      return fail(res, 401, 'Token tidak valid atau kedaluwarsa.');
    }

    return next(error);
  }
}

function adminOnly(req, res, next) {
  return req.user?.role === 'Admin'
    ? next()
    : fail(res, 403, 'Fitur ini hanya dapat diakses Admin.');
}

module.exports = { authenticate, adminOnly };
