import * as Kuis from "../models/kuis.model.js";

export async function daftarKuis(req, res, next) {
  try {
    const daftar = await Kuis.ambilSemuaByGuru(req.guru.id);
    res.json({ data: daftar, pesan: "Daftar kuis berhasil diambil" });
  } catch (err) {
    next(err);
  }
}

export async function detailKuis(req, res, next) {
  try {
    const kuis = await Kuis.ambilDetailById(req.params.id, req.guru.id);
    if (!kuis) {
      return res
        .status(404)
        .json({ data: null, pesan: "Kuis tidak ditemukan" });
    }
    res.json({ data: kuis, pesan: "Detail kuis berhasil diambil" });
  } catch (err) {
    next(err);
  }
}

export async function buatKuis(req, res, next) {
  try {
    const { judul, mapel, bab, kelasSasaran, kelas_sasaran, status } = req.body;
    if (!judul || !mapel) {
      return res
        .status(400)
        .json({ data: null, pesan: "Judul dan mata pelajaran wajib diisi" });
    }

    const kuis = await Kuis.simpan({
      guruId: req.guru.id,
      judul,
      mapel,
      bab,
      kelasSasaran: kelasSasaran ?? kelas_sasaran ?? "",
      status,
    });

    res.status(201).json({ data: kuis, pesan: "Kuis berhasil dibuat" });
  } catch (err) {
    next(err);
  }
}

export async function ubahKuis(req, res, next) {
  try {
    const { judul, mapel, bab, kelasSasaran, kelas_sasaran, status } = req.body;
    const kuis = await Kuis.ubah(req.params.id, req.guru.id, {
      judul,
      mapel,
      bab,
      kelasSasaran: kelasSasaran ?? kelas_sasaran,
      status,
    });

    if (!kuis) {
      return res
        .status(404)
        .json({ data: null, pesan: "Kuis tidak ditemukan" });
    }

    res.json({ data: kuis, pesan: "Kuis berhasil diperbarui" });
  } catch (err) {
    next(err);
  }
}

export async function hapusKuis(req, res, next) {
  try {
    const terhapus = await Kuis.hapus(req.params.id, req.guru.id);
    if (!terhapus) {
      return res
        .status(404)
        .json({ data: null, pesan: "Kuis tidak ditemukan" });
    }
    res.json({ data: null, pesan: "Kuis berhasil dihapus" });
  } catch (err) {
    next(err);
  }
}
