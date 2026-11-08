const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');

const model = require('../models/authModel');
const { ok, fail, asyncHandler } = require('../utils/response');
const validate = require('../middlewares/validateMiddleware');

exports.setupStatus = asyncHandler(async (req, res) =>
  ok(res, {
    needsAdmin: (await model.countUsers()) === 0,
    requiresSetupKey: process.env.NODE_ENV === 'production'
  })
);

exports.setupAdminRules = [
  body('username').trim().isLength({ min: 4, max: 50 }),
  body('password').isLength({ min: 8 }),
  body('nama_lengkap').trim().notEmpty()
];

exports.createFirstAdmin = [
  validate,
  asyncHandler(async (req, res) => {
    const setupKey = process.env.INITIAL_ADMIN_SETUP_KEY;

    if (
      process.env.NODE_ENV === 'production' &&
      (!setupKey || req.get('x-initial-admin-setup-key') !== setupKey)
    ) {
      return fail(
        res,
        403,
        'Kunci setup Admin tidak valid atau belum dikonfigurasi.'
      );
    }

    if (await model.countUsers() > 0) {
      return fail(res, 403, 'Admin awal sudah dibuat. Gunakan login.');
    }

    const hash = await bcrypt.hash(req.body.password, 12);
    await model.createFirstAdmin(
      req.body.username,
      hash,
      req.body.nama_lengkap
    );

    return ok(res, null, 'Admin pertama berhasil dibuat. Silakan login.');
  })
];

exports.loginRules = [
  body('username').trim().isLength({ min: 1, max: 50 }),
  body('password').isLength({ min: 1, max: 128 })
];

exports.login = [
  validate,
  asyncHandler(async (req, res) => {
    const user = await model.findActiveByUsername(req.body.username);

    if (!user || !(await bcrypt.compare(req.body.password, user.password))) {
      return fail(res, 401, 'Username atau password salah.');
    }

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET belum dikonfigurasi.');
    }

    const sessionId = crypto.randomUUID();
    const expiresIn = process.env.JWT_EXPIRES_IN || '8h';

    const payload = {
      id_user: user.id_user,
      username: user.username,
      nama_lengkap: user.nama_lengkap,
      role: user.role,
      token_version: Number(user.token_version || 0),
      jti: sessionId
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      algorithm: 'HS256',
      expiresIn
    });

    const decoded = jwt.decode(token);
    if (!decoded || !decoded.exp) {
      throw new Error('Masa berlaku token tidak dapat ditentukan.');
    }

    await model.cleanupSessions();
    await model.createSession(
      sessionId,
      user.id_user,
      new Date(decoded.exp * 1000)
    );

    return ok(
      res,
      {
        token,
        user: {
          id_user: payload.id_user,
          username: payload.username,
          nama_lengkap: payload.nama_lengkap,
          role: payload.role
        }
      },
      'Login berhasil.'
    );
  })
];

exports.logout = asyncHandler(async (req, res) => {
  await model.revokeSession(req.authSessionId, req.user.id_user);
  return ok(res, null, 'Logout berhasil. Sesi ini sudah dicabut.');
});

exports.me = (req, res) => ok(res, req.user);
