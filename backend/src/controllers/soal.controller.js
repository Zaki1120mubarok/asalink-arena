import * as Soal from "../models/soal.model.js";

export async function buatSoal(req, res, next) {
  try {
    const {
      kuisId,
      kuis_id,
      tipe = "pilihan_ganda",
      teks,
      bloom,
      kesulitan,
      durasiDetik,
      durasi_detik,
      pembahasan,
      opsi,
    } = req.body;

    const targetKuisId = kuisId ?? kuis_id;
    if (!teks || !targetKuisId) {
      return res
        .status(400)
        .json({ data: null, pesan: "Teks soal dan kuis wajib diisi" });
    }

    if (tipe !== "isian") {
      if (
        !Array.isArray(opsi) ||
        opsi.filter((o) => Boolean(o.is_kunci ?? o.kunci)).length !== 1
      ) {
        return res.status(400).json({
          data: null,
          pesan: "Harus ada tepat satu kunci jawaban",
        });
      }
    }

    const soal = await Soal.simpan({
      guruId: req.guru.id,
      kuisId: targetKuisId,
      tipe,
      teks,
      bloom,
      kesulitan,
      durasiDetik: durasiDetik ?? durasi_detik ?? 30,
      pembahasan,
      opsi: opsi || [],
    });

    if (!soal) {
      return res
        .status(404)
        .json({ data: null, pesan: "Kuis tujuan tidak ditemukan" });
    }

    res.status(201).json({ data: soal, pesan: "Soal tersimpan" });
  } catch (err) {
    next(err);
  }
}

export async function ubahSoal(req, res, next) {
  try {
    const {
      tipe,
      teks,
      bloom,
      kesulitan,
      durasiDetik,
      durasi_detik,
      pembahasan,
      opsi,
    } = req.body;

    if (Array.isArray(opsi) && tipe !== "isian") {
      if (opsi.filter((o) => Boolean(o.is_kunci ?? o.kunci)).length !== 1) {
        return res.status(400).json({
          data: null,
          pesan: "Harus ada tepat satu kunci jawaban",
        });
      }
    }

    const soal = await Soal.ubah(req.params.id, req.guru.id, {
      tipe,
      teks,
      bloom,
      kesulitan,
      durasiDetik: durasiDetik ?? durasi_detik,
      pembahasan,
      opsi,
    });

    if (!soal) {
      return res
        .status(404)
        .json({ data: null, pesan: "Soal tidak ditemukan" });
    }

    res.json({ data: soal, pesan: "Soal berhasil diperbarui" });
  } catch (err) {
    next(err);
  }
}

export async function hapusSoal(req, res, next) {
  try {
    const terhapus = await Soal.hapus(req.params.id, req.guru.id);
    if (!terhapus) {
      return res
        .status(404)
        .json({ data: null, pesan: "Soal tidak ditemukan" });
    }
    res.json({ data: null, pesan: "Soal berhasil dihapus" });
  } catch (err) {
    next(err);
  }
}
