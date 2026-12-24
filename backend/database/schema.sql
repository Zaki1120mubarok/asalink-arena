CREATE DATABASE IF NOT EXISTS dolan CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE dolan;

CREATE TABLE IF NOT EXISTS guru (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  mapel VARCHAR(80) DEFAULT 'Umum',
  sekolah VARCHAR(150) DEFAULT '',
  avatar_url MEDIUMTEXT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS kelas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guru_id INT NOT NULL,
  nama VARCHAR(100) NOT NULL,
  jenjang VARCHAR(20) NOT NULL DEFAULT 'Lainnya',
  tahun_ajaran VARCHAR(50) NOT NULL,
  mapel VARCHAR(80) NOT NULL DEFAULT 'Umum',
  kode_gabung VARCHAR(20) NOT NULL UNIQUE,
  FOREIGN KEY (guru_id) REFERENCES guru(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS pengaturan_guru (
  guru_id INT PRIMARY KEY,
  kelas_default_id INT NULL,
  mapel_default VARCHAR(80) NOT NULL DEFAULT '',
  bab_default VARCHAR(100) NOT NULL DEFAULT '',
  jumlah_soal_default TINYINT UNSIGNED NOT NULL DEFAULT 5,
  durasi_default SMALLINT UNSIGNED NOT NULL DEFAULT 30,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (guru_id) REFERENCES guru(id) ON DELETE CASCADE,
  FOREIGN KEY (kelas_default_id) REFERENCES kelas(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS siswa (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kelas_id INT NOT NULL,
  nama VARCHAR(100) NOT NULL,
  nis VARCHAR(30) NOT NULL,
  tim_default CHAR(1) DEFAULT 'A',
  login_terakhir DATETIME NULL,
  FOREIGN KEY (kelas_id) REFERENCES kelas(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS kuis (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guru_id INT NOT NULL,
  judul VARCHAR(150) NOT NULL,
  mapel VARCHAR(80) NOT NULL,
  bab VARCHAR(100) DEFAULT '',
  kelas_sasaran VARCHAR(50) DEFAULT '',
  status ENUM('draf', 'siap') DEFAULT 'draf',
  FOREIGN KEY (guru_id) REFERENCES guru(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS soal (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kuis_id INT NOT NULL,
  tipe ENUM('pilihan_ganda', 'benar_salah', 'isian') DEFAULT 'pilihan_ganda',
  teks TEXT NOT NULL,
  bloom ENUM('C1', 'C2', 'C3', 'C4', 'C5', 'C6') DEFAULT 'C1',
  kesulitan ENUM('mudah', 'sedang', 'sulit') DEFAULT 'sedang',
  durasi_detik INT DEFAULT 30,
  pembahasan TEXT NULL,
  jawaban_acuan TEXT NULL,
  kata_kunci_tts VARCHAR(255) NULL,
  FOREIGN KEY (kuis_id) REFERENCES kuis(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS opsi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  soal_id INT NOT NULL,
  huruf CHAR(1) NOT NULL,
  teks VARCHAR(255) NOT NULL,
  is_kunci BOOLEAN DEFAULT FALSE,
  FOREIGN KEY (soal_id) REFERENCES soal(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sesi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guru_id INT NOT NULL,
  kuis_id INT NOT NULL,
  kelas_id INT NOT NULL,
  nama VARCHAR(120) NOT NULL,
  template ENUM('speed_clash', 'rebut_sawah') DEFAULT 'speed_clash',
  mode ENUM('latihan', 'arena') DEFAULT 'arena',
  kode_room CHAR(6) NOT NULL UNIQUE,
  status ENUM('draf', 'terjadwal', 'berlangsung', 'selesai') DEFAULT 'terjadwal',
  jadwal DATETIME NULL,
  mulai_at DATETIME NULL,
  selesai_at DATETIME NULL,
  FOREIGN KEY (guru_id) REFERENCES guru(id) ON DELETE CASCADE,
  FOREIGN KEY (kuis_id) REFERENCES kuis(id) ON DELETE CASCADE,
  FOREIGN KEY (kelas_id) REFERENCES kelas(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS peserta_sesi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sesi_id INT NOT NULL,
  siswa_id INT NOT NULL,
  tim CHAR(1) NOT NULL,
  poin INT DEFAULT 0,
  tereliminasi BOOLEAN DEFAULT FALSE,
  FOREIGN KEY (sesi_id) REFERENCES sesi(id) ON DELETE CASCADE,
  FOREIGN KEY (siswa_id) REFERENCES siswa(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS petak_sawah (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sesi_id INT NOT NULL,
  baris TINYINT NOT NULL,
  kolom TINYINT NOT NULL,
  nilai INT NOT NULL,
  tim_pemilik CHAR(1) NULL,
  FOREIGN KEY (sesi_id) REFERENCES sesi(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS latihan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  siswa_id INT NOT NULL,
  kuis_id INT NOT NULL,
  skor INT DEFAULT 0,
  mulai_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  selesai_at DATETIME NULL,
  FOREIGN KEY (siswa_id) REFERENCES siswa(id) ON DELETE CASCADE,
  FOREIGN KEY (kuis_id) REFERENCES kuis(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS jawaban (
  id INT AUTO_INCREMENT PRIMARY KEY,
  siswa_id INT NOT NULL,
  soal_id INT NOT NULL,
  opsi_id INT NULL,
  sesi_id INT NULL,
  latihan_id INT NULL,
  isian VARCHAR(255) NULL,
  benar BOOLEAN DEFAULT FALSE,
  waktu_ms INT DEFAULT 0,
  yakin ENUM('ragu', 'cukup', 'yakin') DEFAULT 'cukup',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (siswa_id) REFERENCES siswa(id) ON DELETE CASCADE,
  FOREIGN KEY (soal_id) REFERENCES soal(id) ON DELETE CASCADE,
  FOREIGN KEY (opsi_id) REFERENCES opsi(id) ON DELETE SET NULL,
  FOREIGN KEY (sesi_id) REFERENCES sesi(id) ON DELETE CASCADE,
  FOREIGN KEY (latihan_id) REFERENCES latihan(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS smartboard (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guru_id INT NOT NULL,
  nama VARCHAR(100) NOT NULL,
  kode_pairing VARCHAR(20) NOT NULL UNIQUE,
  terakhir_aktif DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (guru_id) REFERENCES guru(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS mapel_kelas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kelas_id INT NOT NULL,
  nama VARCHAR(80) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_mapel_kelas_nama (kelas_id, nama),
  FOREIGN KEY (kelas_id) REFERENCES kelas(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS game_sesi_runtime (
  kode CHAR(6) PRIMARY KEY,
  guru_id INT NOT NULL,
  snapshot JSON NOT NULL,
  dibuat_pada DATETIME NOT NULL,
  diperbarui_pada DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (guru_id) REFERENCES guru(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS hasil_permainan (
  id VARCHAR(100) PRIMARY KEY,
  guru_id INT NOT NULL,
  kode_sesi CHAR(6) NOT NULL,
  nama_sesi VARCHAR(120) NOT NULL,
  kelas_id VARCHAR(50) DEFAULT '',
  kelas_nama VARCHAR(100) NOT NULL,
  mode VARCHAR(30) NOT NULL,
  jumlah_soal INT NOT NULL,
  peserta_id VARCHAR(64) NOT NULL,
  nama_peserta VARCHAR(100) NOT NULL,
  nis VARCHAR(30) NOT NULL,
  skor INT NOT NULL DEFAULT 0,
  jumlah_benar INT NOT NULL DEFAULT 0,
  jumlah_salah INT NOT NULL DEFAULT 0,
  selesai_pada DATETIME NOT NULL,
  UNIQUE KEY uq_hasil_sesi_peserta (kode_sesi, peserta_id),
  INDEX idx_hasil_guru_selesai (guru_id, selesai_pada),
  FOREIGN KEY (guru_id) REFERENCES guru(id) ON DELETE CASCADE
);