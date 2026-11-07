const { validationResult } = require('express-validator');
module.exports = function validate(req, res, next) {
 const errors = validationResult(req);
 if (!errors.isEmpty()) return res.status(400).json({ success:false, message:'Validasi gagal.', errors:errors.array() });
 next();
};
