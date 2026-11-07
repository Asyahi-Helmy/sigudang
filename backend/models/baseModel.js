const db = require('../config/db');
exports.query = async (sql, params = []) => (await db.query(sql, params)).rows;
exports.execute = (sql, params = []) => db.query(sql, params);
exports.transaction = callback => db.transaction(callback);
exports.db = db;
