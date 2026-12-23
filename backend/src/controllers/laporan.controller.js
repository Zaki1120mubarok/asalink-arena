import { daftarHasilGame } from "../models/laporan.model.js";

export function getLaporan(req, res) {
  const hasil = daftarHasilGame();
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
}