<<<<<<< HEAD
const laporan = require("../models/laporan");

const laporancontroller = {
  // get /api/laporan -> mengambil data lengkap (statistik, grafik, dan tabel riwayat)
  getlaporanlengkap: async (req, res) => {
    try {
      const kelas = req.query.kelas || "semua";

      const [statistik, grafik, riwayat] = await Promise.all([
        laporan.getstatistik(kelas),
        laporan.getgrafikbab(kelas),
        laporan.getsemua(kelas),
      ]);

      return res.status(200).json({
        sukses: true,
        pesan: "data laporan berhasil diambil",
        data: {
          statistik,
          grafik,
          riwayat,
        },
      });
    } catch (error) {
      return res.status(500).json({
        sukses: false,
        pesan: "gagal mengambil data laporan",
        error: error.message,
      });
    }
  },

  // get /api/laporan/:id -> mengambil satu detail laporan
  getdetaillaporan: async (req, res) => {
    try {
      const { id } = req.params;
      const data = await laporan.getbyid(id);

      if (!data) {
        return res.status(404).json({
          sukses: false,
          pesan: "data laporan tidak ditemukan",
        });
      }

      return res.status(200).json({
        sukses: true,
        data,
      });
    } catch (error) {
      return res.status(500).json({
        sukses: false,
        pesan: "terjadi kesalahan pada server",
        error: error.message,
      });
    }
  },

  // post /api/laporan -> menyimpan hasil sesi game yang baru selesai
  tambahlaporan: async (req, res) => {
    try {
      const { tanggal, judul, bab, kelas, jumlahpeserta, ratarata, juara1 } = req.body;

      if (!judul || !kelas || ratarata === undefined) {
        return res.status(400).json({
          sukses: false,
          pesan: "judul, kelas, dan ratarata wajib diisi",
        });
      }

      const laporanbaru = await laporan.tambah({
        tanggal: tanggal || new Date().toISOString().split("T")[0],
        judul,
        bab: bab || "umum",
        kelas,
        jumlahpeserta: jumlahpeserta || 0,
        ratarata,
        juara1: juara1 || "-",
      });

      return res.status(201).json({
        sukses: true,
        pesan: "laporan sesi game berhasil disimpan",
        data: laporanbaru,
      });
    } catch (error) {
      return res.status(500).json({
        sukses: false,
        pesan: "gagal menyimpan laporan",
        error: error.message,
      });
    }
  },

  // delete /api/laporan/:id -> menghapus riwayat laporan
  hapuslaporan: async (req, res) => {
    try {
      const { id } = req.params;
      const berhasil = await laporan.hapus(id);

      if (!berhasil) {
        return res.status(404).json({
          sukses: false,
          pesan: "data laporan tidak ditemukan",
        });
      }

      return res.status(200).json({
        sukses: true,
        pesan: "data laporan berhasil dihapus",
      });
    } catch (error) {
      return res.status(500).json({
        sukses: false,
        pesan: "gagal menghapus laporan",
        error: error.message,
      });
    }
  },
};

module.exports = laporancontroller;
=======
﻿import * as Kelas from "../models/kelas.model.js";
import * as Laporan from "../models/laporan.model.js";

export async function laporanKelas(req, res, next) {
  try {
    const kelas = await Kelas.cariById(req.params.id, req.guru.id);
    if (!kelas) {
      return res
        .status(404)
        .json({ data: null, pesan: "Kelas tidak ditemukan" });
    }

    const rekapBloom = await Laporan.akurasiBloomByKelas(kelas.id);
    res.json({
      data: {
        kelas,
        rekapBloom,
      },
      pesan: "Rekap akurasi Bloom berhasil diambil",
    });
  } catch (err) {
    next(err);
  }
}
>>>>>>> 7a6001575794db42f7626fe0d338791f6db93720
