import {
  daftarHasilGame,
  hapusHasilGame,
  perbaruiHasilGame,
} from "../models/laporan.model.js";

export async function getLaporan(req, res, next) {
  try {
    const hasil = await daftarHasilGame(req.guru.id);
    res.json({
      data: {
        totalSesi: new Set(hasil.map((item) => item.kodeSesi)).size,
        totalPeserta: hasil.length,
        totalSoalTerlaksana: hasil.reduce(
          (total, item) => total + item.jumlahSoal,
          0
        ),
        hasil,
      },
      pesan: "Laporan hasil game berhasil diambil",
    });
  } catch (error) {
    next(error);
  }
}

export async function updateLaporan(req, res, next) {
  try {
    const id =
      typeof req.params.id === "string" ? req.params.id.trim() : "";
    if (!id) {
      return res.status(400).json({
        data: null,
        pesan: "ID hasil permainan tidak valid",
      });
    }
    const data = await perbaruiHasilGame(req.guru.id, id, req.body);
    res.json({
      data,
      pesan: "Hasil permainan berhasil diperbarui",
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteLaporan(req, res, next) {
  try {
    const id =
      typeof req.params.id === "string" ? req.params.id.trim() : "";
    if (!id) {
      return res.status(400).json({
        data: null,
        pesan: "ID hasil permainan tidak valid",
      });
    }
    await hapusHasilGame(req.guru.id, id);
    res.json({
      data: { id },
      pesan: "Hasil permainan berhasil dihapus",
    });
  } catch (error) {
    next(error);
  }
}