<<<<<<< HEAD
const db = require("../config/database");

const laporan = {
  // mengambil ringkasan statistik untuk 4 kartu atas
  getstatistik: async (kelas = "semua") => {
    let query = `
      select 
        count(*) as totalsesi,
        coalesce(sum(jumlahpeserta), 0) as totalpeserta,
        coalesce(round(avg(ratarata), 1), 0) as ratarataskor,
        coalesce(round((sum(case when ratarata >= 75 then 1 else 0 end) / nullif(count(*), 0)) * 100), 0) as tingkatketuntasan
      from laporan
    `;
    const params = [];

    if (kelas !== "semua") {
      query += " where lower(kelas) = lower(?)";
      params.push(kelas);
    }

    const [rows] = await db.query(query, params);
    return rows[0];
  },

  // mengambil rata-rata nilai per bab/materi untuk grafik batang
  getgrafikbab: async (kelas = "semua") => {
    let query = `
      select 
        bab as label,
        round(avg(ratarata), 0) as nilai
      from laporan
    `;
    const params = [];

    if (kelas !== "semua") {
      query += " where lower(kelas) = lower(?)";
      params.push(kelas);
    }

    query += " group by bab order by id asc";
    const [rows] = await db.query(query, params);
    return rows;
  },

  // mengambil seluruh riwayat sesi game (dengan filter kelas opsional)
  getsemua: async (kelas = "semua") => {
    let query = "select * from laporan";
    const params = [];

    if (kelas !== "semua") {
      query += " where lower(kelas) = lower(?)";
      params.push(kelas);
    }

    query += " order by tanggal desc";
    const [rows] = await db.query(query, params);
    return rows;
  },

  // mengambil detail satu laporan berdasarkan id
  getbyid: async (id) => {
    const [rows] = await db.query("select * from laporan where id = ?", [id]);
    return rows[0];
  },

  // menyimpan hasil sesi game baru ke tabel laporan
  tambah: async (data) => {
    const { tanggal, judul, bab, kelas, jumlahpeserta, ratarata, juara1 } = data;
    const query = `
      insert into laporan (tanggal, judul, bab, kelas, jumlahpeserta, ratarata, juara1)
      values (?, ?, ?, ?, ?, ?, ?)
    `;
    const [result] = await db.query(query, [
      tanggal,
      judul,
      bab,
      kelas,
      jumlahpeserta,
      ratarata,
      juara1,
    ]);
    return { id: result.insertId, ...data };
  },

  // menghapus riwayat laporan berdasarkan id
  hapus: async (id) => {
    const [result] = await db.query("delete from laporan where id = ?", [id]);
    return result.affectedRows > 0;
  },
};

module.exports = laporan;
=======
﻿import db from "../config/db.js";

export async function akurasiBloomByKelas(kelasId) {
  const [rows] = await db.query(
    `SELECT s.bloom,
            ROUND(AVG(j.benar) * 100) AS persen_benar,
            COUNT(*) AS jumlah_jawaban
     FROM jawaban j
     JOIN soal s ON s.id = j.soal_id
     JOIN siswa sw ON sw.id = j.siswa_id
     WHERE sw.kelas_id = ?
     GROUP BY s.bloom
     ORDER BY s.bloom`,
    [kelasId]
  );
  return rows;
}
>>>>>>> 7a6001575794db42f7626fe0d338791f6db93720
