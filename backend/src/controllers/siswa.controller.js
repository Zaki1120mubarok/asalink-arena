import * as Kelas from "../models/kelas.model.js";
import * as Siswa from "../models/siswa.model.js";

export async function daftarSiswaKelas(req, res, next) {
  try {
    const kelas = await Kelas.cariById(req.params.id, req.guru.id);
    if (!kelas) {
      return res
        .status(404)
        .json({ data: null, pesan: "Kelas tidak ditemukan" });
    }

    const daftar = await Siswa.ambilByKelas(kelas.id);
    res.json({ data: daftar, pesan: "Daftar siswa berhasil diambil" });
  } catch (err) {
    next(err);
  }
}

export async function tambahSiswa(req, res, next) {
  try {
    const kelas = await Kelas.cariById(req.params.id, req.guru.id);
    if (!kelas) {
      return res
        .status(404)
        .json({ data: null, pesan: "Kelas tidak ditemukan" });
    }

    const { nama, nis, timDefault, tim_default } = req.body;
    if (!nama || !nis) {
      return res
        .status(400)
        .json({ data: null, pesan: "Nama dan NIS siswa wajib diisi" });
    }

    const siswa = await Siswa.simpan({
      kelasId: kelas.id,
      nama,
      nis,
      timDefault: timDefault ?? tim_default ?? "A",
    });

    res.status(201).json({ data: siswa, pesan: "Siswa berhasil ditambahkan" });
  } catch (err) {
    next(err);
  }
}

export async function ubahSiswa(req, res, next) {
  try {
    const { nama, nis, timDefault, tim_default } = req.body;
    const siswa = await Siswa.ubah(req.params.id, req.guru.id, {
      nama,
      nis,
      timDefault: timDefault ?? tim_default,
    });

    if (!siswa) {
      return res
        .status(404)
        .json({ data: null, pesan: "Siswa tidak ditemukan" });
    }

    res.json({ data: siswa, pesan: "Data siswa berhasil diperbarui" });
  } catch (err) {
    next(err);
  }
}

export async function hapusSiswa(req, res, next) {
  try {
    const terhapus = await Siswa.hapus(req.params.id, req.guru.id);
    if (!terhapus) {
      return res
        .status(404)
        .json({ data: null, pesan: "Siswa tidak ditemukan" });
    }
    res.json({ data: null, pesan: "Siswa berhasil dihapus" });
  } catch (err) {
    next(err);
  }
}
