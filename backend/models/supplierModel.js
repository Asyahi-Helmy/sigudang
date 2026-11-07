const { query } = require('./baseModel');

exports.list = ({ includeInactive = false } = {}) => query(
  `SELECT * FROM t_supplier
   ${includeInactive ? '' : 'WHERE status_aktif = 1'}
   ORDER BY id_supplier DESC`
);

exports.find = async id => (await query(
  'SELECT * FROM t_supplier WHERE id_supplier=? AND status_aktif=1', [id]
))[0];

exports.findAny = async id => (await query(
  'SELECT * FROM t_supplier WHERE id_supplier=?', [id]
))[0];
