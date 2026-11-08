-- SIGUDANG schema untuk MySQL 8+ / Laragon
CREATE DATABASE IF NOT EXISTS sigudang_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sigudang_db;

CREATE TABLE IF NOT EXISTS t_user (
  id_user INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  nama_lengkap VARCHAR(100) NOT NULL,
  role ENUM('Admin','Pegawai') NOT NULL,
  status_aktif TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  token_version INT NOT NULL DEFAULT 0
) ENGINE=InnoDB;


-- Satu baris untuk setiap sesi/perangkat/browser yang berhasil login.
-- Logout mencabut hanya sesi yang sedang digunakan, bukan sesi perangkat lain.
CREATE TABLE IF NOT EXISTS t_sesi (
  id_sesi VARCHAR(36) PRIMARY KEY,
  id_user INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL,
  KEY idx_sesi_user (id_user),
  KEY idx_sesi_expiry (expires_at),
  CONSTRAINT fk_sesi_user FOREIGN KEY (id_user) REFERENCES t_user(id_user)
    ON DELETE CASCADE
) ENGINE=InnoDB;


-- Pembatasan percobaan login/setup yang dibagi antar-instance aplikasi.
-- id_key adalah hash dari scope + alamat IP, bukan alamat IP mentah.
CREATE TABLE IF NOT EXISTS t_rate_limit (
  id_key VARCHAR(64) PRIMARY KEY,
  window_started_at DATETIME NOT NULL,
  attempt_count INT NOT NULL DEFAULT 0,
  KEY idx_rate_limit_window (window_started_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS t_supplier (
  id_supplier INT AUTO_INCREMENT PRIMARY KEY,
  nama_supplier VARCHAR(100) NOT NULL,
  no_telepon VARCHAR(30),
  alamat TEXT,
  status_aktif TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS t_barang (
  id_barang VARCHAR(20) PRIMARY KEY,
  id_supplier INT NULL,
  nama_barang VARCHAR(100) NOT NULL,
  satuan_unit VARCHAR(20) NOT NULL,
  harga_beli DECIMAL(14,2) NOT NULL DEFAULT 0,
  harga_jual DECIMAL(14,2) NOT NULL DEFAULT 0,
  stok INT NOT NULL DEFAULT 0,
  stok_minimum INT NOT NULL DEFAULT 5,
  status_aktif TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_barang_supplier FOREIGN KEY (id_supplier) REFERENCES t_supplier(id_supplier)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_barang_stok CHECK (stok >= 0),
  CONSTRAINT chk_barang_harga CHECK (harga_beli >= 0 AND harga_jual >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS t_transaksi (
  id_transaksi BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_barang VARCHAR(20) NOT NULL,
  id_user INT NOT NULL,
  tanggal_transaksi DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  jenis_transaksi ENUM('Masuk','Keluar') NOT NULL,
  jumlah INT NOT NULL,
  keterangan VARCHAR(255),
  harga_beli_saat_transaksi DECIMAL(14,2) NOT NULL DEFAULT 0,
  harga_jual_saat_transaksi DECIMAL(14,2) NOT NULL DEFAULT 0,
  CONSTRAINT fk_transaksi_barang FOREIGN KEY (id_barang) REFERENCES t_barang(id_barang)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_transaksi_user FOREIGN KEY (id_user) REFERENCES t_user(id_user)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_transaksi_jumlah CHECK (jumlah > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS t_audit_log (
  id_log BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_user INT NOT NULL,
  nama_pengguna VARCHAR(100) NOT NULL,
  aktivitas ENUM('Tambah','Edit','Hapus','Transaksi') NOT NULL,
  deskripsi TEXT NOT NULL,
  tanggal_aktivitas DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_user FOREIGN KEY (id_user) REFERENCES t_user(id_user)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;


-- Akun Admin pertama dibuat melalui halaman setup aplikasi.
-- Tidak ada username/password default yang ditanam dalam script.
