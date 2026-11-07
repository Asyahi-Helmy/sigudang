const { query } = require('./baseModel');

exports.list = ({ includeInactive = false } = {}) => query(
  `SELECT b.*, s.nama_supplier
   FROM t_barang b
   LEFT JOIN t_supplier s ON b.id_supplier = s.id_supplier
   ${includeInactive ? '' : 'WHERE b.status_aktif = 1'}
   ORDER BY b.nama_barang`
);

exports.find = async id => (await query(
  'SELECT b.*, s.nama_supplier FROM t_barang b LEFT JOIN t_supplier s ON b.id_supplier=s.id_supplier WHERE b.id_barang=? AND b.status_aktif=1',
  [id]
))[0];

exports.findAny = async id => (await query(
  'SELECT b.*, s.nama_supplier FROM t_barang b LEFT JOIN t_supplier s ON b.id_supplier=s.id_supplier WHERE b.id_barang=?',
  [id]
))[0];
