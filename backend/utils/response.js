exports.ok = (res, data, message = 'Berhasil') => res.json({ success: true, message, data });
exports.fail = (res, status, message) => res.status(status).json({ success: false, message });
exports.asyncHandler = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
exports.handleError = (err, req, res, next) => {
  console.error(err);
  if (err.code === 'ER_DUP_ENTRY' || err.code === '23505') return res.status(409).json({ success:false, message:'Data sudah digunakan atau sudah tersedia.' });
  res.status(err.status || 500).json({ success:false, message: err.status ? err.message : 'Terjadi kesalahan pada server. Periksa konfigurasi dan log backend.' });
};
