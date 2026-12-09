import * as Kelas from "../models/kelas.model.js";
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
