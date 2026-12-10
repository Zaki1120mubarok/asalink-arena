import db from "../config/database.js"; // sesuaikan nama file koneksi db milik Zaki jika berbeda

const laporanModel = {
  // Mengambil ringkasan statistik 4 kartu atas
  getStatistik: async (kelas = "semua") => {
    let query = `
      SELECT 
        COUNT(*) AS totalSesi,
        COALESCE(SUM(jumlahPeserta), 0) AS totalPeserta,
        COALESCE(ROUND(AVG(rataRata), 1), 0) AS rataRataSkor,
        COALESCE(ROUND((SUM(CASE WHEN rataRata >= 75 THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0)) * 100), 0) AS tingkatKetuntasan
      FROM laporan
    `;
    const params = [];

    if (kelas !== "semua") {
      query += " WHERE LOWER(kelas) = LOWER(?)";
      params.push(kelas);
    }

    const [rows] = await db.query(query, params);
    return rows[0];
  },

  // Mengambil grafik rata-rata nilai per bab
  getGrafikBab: async (kelas = "semua") => {
    let query = `
      SELECT 
        bab AS label,
        ROUND(AVG(rataRata), 0) AS nilai
      FROM laporan
    `;
    const params = [];

    if (kelas !== "semua") {
      query += " WHERE LOWER(kelas) = LOWER(?)";
      params.push(kelas);
    }

    query += " GROUP BY bab ORDER BY id ASC";
    const [rows] = await db.query(query, params);
    return rows;
  },

  // Mengambil semua riwayat sesi game
  getSemua: async (kelas = "semua") => {
    let query = "SELECT * FROM laporan";
    const params = [];

    if (kelas !== "semua") {
      query += " WHERE LOWER(kelas) = LOWER(?)";
      params.push(kelas);
    }

    query += " ORDER BY tanggal DESC";
    const [rows] = await db.query(query, params);
    return rows;
  },

  // Mengambil laporan berdasarkan ID kelas (mempertahankan fitur awal Zaki)
  getByKelasId: async (kelasId) => {
    const [rows] = await db.query(
      "SELECT * FROM laporan WHERE kelas_id = ? ORDER BY tanggal DESC",
      [kelasId]
    );
    return rows;
  },

  // Menyimpan laporan sesi game baru
  tambah: async (data) => {
    const { tanggal, judul, bab, kelas, jumlahPeserta, rataRata, juara1 } = data;
    const query = `
      INSERT INTO laporan (tanggal, judul, bab, kelas, jumlahPeserta, rataRata, juara1)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    const [result] = await db.query(query, [
      tanggal,
      judul,
      bab,
      kelas,
      jumlahPeserta,
      rataRata,
      juara1,
    ]);
    return { id: result.insertId, ...data };
  },

  // Menghapus laporan
  hapus: async (id) => {
    const [result] = await db.query("DELETE FROM laporan WHERE id = ?", [id]);
    return result.affectedRows > 0;
  },
};

export default laporanModel;