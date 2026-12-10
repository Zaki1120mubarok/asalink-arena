import laporanModel from "../models/laporan.model.js";

// Endpoint bawaan Zaki: GET /api/laporan/kelas/:id
export const laporanKelas = async (req, res) => {
  try {
    const { id } = req.params;
    const data = await laporanModel.getByKelasId(id);
    return res.status(200).json({
      sukses: true,
      data,
    });
  } catch (error) {
    return res.status(500).json({
      sukses: false,
      pesan: "Gagal mengambil laporan kelas",
      error: error.message,
    });
  }
};

// Endpoint lengkap Anda: GET /api/laporan
export const getLaporanLengkap = async (req, res) => {
  try {
    const kelas = req.query.kelas || "semua";
    const [statistik, grafik, riwayat] = await Promise.all([
      laporanModel.getStatistik(kelas),
      laporanModel.getGrafikBab(kelas),
      laporanModel.getSemua(kelas),
    ]);

    return res.status(200).json({
      sukses: true,
      data: { statistik, grafik, riwayat },
    });
  } catch (error) {
    return res.status(500).json({
      sukses: false,
      pesan: "Gagal mengambil data laporan lengkap",
      error: error.message,
    });
  }
};

// Endpoint Anda: POST /api/laporan
export const tambahLaporan = async (req, res) => {
  try {
    const { tanggal, judul, bab, kelas, jumlahPeserta, rataRata, juara1 } = req.body;

    if (!judul || !kelas || rataRata === undefined) {
      return res.status(400).json({
        sukses: false,
        pesan: "Judul, kelas, dan rata-rata wajib diisi",
      });
    }

    const laporanBaru = await laporanModel.tambah({
      tanggal: tanggal || new Date().toISOString().split("T")[0],
      judul,
      bab: bab || "Umum",
      kelas,
      jumlahPeserta: jumlahPeserta || 0,
      rataRata,
      juara1: juara1 || "-",
    });

    return res.status(201).json({
      sukses: true,
      pesan: "Laporan berhasil disimpan",
      data: laporanBaru,
    });
  } catch (error) {
    return res.status(500).json({
      sukses: false,
      pesan: "Gagal menyimpan laporan",
      error: error.message,
    });
  }
};

// Endpoint Anda: DELETE /api/laporan/:id
export const hapusLaporan = async (req, res) => {
  try {
    const { id } = req.params;
    const berhasil = await laporanModel.hapus(id);

    if (!berhasil) {
      return res.status(404).json({
        sukses: false,
        pesan: "Data laporan tidak ditemukan",
      });
    }

    return res.status(200).json({
      sukses: true,
      pesan: "Data laporan berhasil dihapus",
    });
  } catch (error) {
    return res.status(500).json({
      sukses: false,
      pesan: "Gagal menghapus laporan",
      error: error.message,
    });
  }
};