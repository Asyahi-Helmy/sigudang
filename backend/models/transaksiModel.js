const { query } = require('./baseModel');
exports.list = () => query(`SELECT t.*,b.nama_barang,b.satuan_unit,u.nama_lengkap AS dicatat_oleh FROM t_transaksi t JOIN t_barang b ON b.id_barang=t.id_barang JOIN t_user u ON u.id_user=t.id_user ORDER BY t.tanggal_transaksi DESC`);
