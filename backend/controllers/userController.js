const bcrypt = require('bcryptjs'); const { body } = require('express-validator'); const model = require('../models/userModel'); const { ok, fail, asyncHandler } = require('../utils/response'); const validate = require('../middlewares/validateMiddleware'); const { db, audit, activeError } = require('./helpers');
exports.createRules = [body('username').trim().isLength({ min: 4, max: 50 }), body('password').isLength({ min: 8 }), body('nama_lengkap').trim().notEmpty(), body('role').isIn(['Admin', 'Pegawai'])];
exports.create = [validate, asyncHandler(async (req, res) => { const hash = await bcrypt.hash(req.body.password, 12); const r = await model.create(req.body, hash); await db.query('INSERT INTO t_audit_log (id_user,nama_pengguna,aktivitas,deskripsi) VALUES (?,?,?,?)', [req.user.id_user, req.user.nama_lengkap, 'Tambah', `Menambahkan pengguna ${req.body.username}`]); ok(res, { id_user: r.insertId }, 'Pengguna berhasil ditambahkan.'); })];
exports.list = asyncHandler(async (req, res) => ok(res, await model.list()));

exports.updateRules = [
    body('nama_lengkap').trim().notEmpty(),
    body('role').isIn(['Admin', 'Pegawai']),
    body('password')
        .optional({ values: 'falsy' })
        .isLength({ min: 8 })
];

exports.update = [
    validate,
    asyncHandler(async (req, res) => {
        const old = await model.findActive(req.params.id);

        if (!old) {
            return fail(res, 404, 'Pengguna tidak ditemukan.');
        }

        if (
            old.role === 'Admin' &&
            req.body.role === 'Pegawai' &&
            await model.countActiveAdmins() <= 1
        ) {
            return fail(
                res,
                400,
                'Admin aktif terakhir tidak dapat diubah menjadi Pegawai.'
            );
        }

        let hash = null;

        if (req.body.password) {
            if (req.body.password.length < 8) {
                return fail(res, 400, 'Password minimal 8 karakter.');
            }

            hash = await bcrypt.hash(req.body.password, 12);
        }

        const securityChanged =
            Boolean(hash) || old.role !== req.body.role;

        await db.transaction(async q => {
            if (securityChanged) {
                await q(
                    `UPDATE t_user
                        SET nama_lengkap = ?,
                            role = ?,
                            password = COALESCE(?, password),
                            token_version = token_version + 1
                        WHERE id_user = ?`,
                    [
                        req.body.nama_lengkap,
                        req.body.role,
                        hash,
                        req.params.id
                    ]
                );
            } else {
                await q(
                    `UPDATE t_user
                        SET nama_lengkap = ?
                        WHERE id_user = ?`,
                    [
                        req.body.nama_lengkap,
                        req.params.id
                    ]
                );
            }

            await audit(
                q,
                req.user,
                'Edit',
                `Mengubah akun ${old.username}`
            );
        });

        ok(
            res,
            null,
            securityChanged
                ? 'Pengguna diperbarui. Sesi lama harus login kembali.'
                : 'Pengguna berhasil diperbarui.'
        );
    })
];

exports.remove = asyncHandler(async (req, res) => {
    if (String(req.user.id_user) === String(req.params.id)) return fail(res, 400, 'Tidak dapat menonaktifkan akun sendiri.');
    const old = await model.findActive(req.params.id); if (!old) return fail(res, 404, 'Pengguna tidak ditemukan.');
    if (old.role === 'Admin' && await model.countActiveAdmins() <= 1) return fail(res, 400, 'Admin aktif terakhir tidak dapat dinonaktifkan.');
    await db.transaction(async q => { await q('UPDATE t_user SET status_aktif=0, token_version=token_version+1 WHERE id_user=?', [req.params.id]); await audit(q, req.user, 'Hapus', `Menonaktifkan akun ${old.username}`); });
    ok(res, null, 'Pengguna dinonaktifkan.');
});
exports.activate = asyncHandler(async (req, res) => {
    const old = await model.findAny(req.params.id); if (!old) return fail(res, 404, 'Pengguna tidak ditemukan.');
    if (Number(old.status_aktif) === 1) return fail(res, 409, 'Pengguna sudah berstatus aktif.');
    await db.transaction(async q => { await q('UPDATE t_user SET status_aktif=1 WHERE id_user=?', [req.params.id]); await audit(q, req.user, 'Edit', `Mengaktifkan kembali akun ${old.username}`); });
    ok(res, null, 'Pengguna berhasil diaktifkan kembali.');
});
