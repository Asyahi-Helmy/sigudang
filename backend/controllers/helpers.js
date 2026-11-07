const db = require('../config/db');
const auditModel = require('../models/auditLogModel');
exports.db = db;
exports.audit = auditModel.write;
exports.hideCosts = (rows, user) => user.role === 'Admin' ? rows : rows.map(({harga_beli, harga_beli_saat_transaksi, harga_jual_saat_transaksi, ...safe}) => safe);
exports.activeError = (message, status=400) => Object.assign(new Error(message), {status});
