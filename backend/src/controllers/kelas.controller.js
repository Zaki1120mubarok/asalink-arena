import * as Kelas from "../models/kelas.model.js";

async function buatKodeGabungUnik() {
  const karakter = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let kode;
  do {
    let acak = "";
    for (let i = 0; i < 3; i += 1) {
      acak += karakter[Math.floor(Math.random() * karakter.length)];
    }
    kode = `KLS-${acak}`;
  } while (await Kelas.cekKodeGabung(kode));
  return kode;
}

export async function daftarKelas(req, res, next) {
  try {
    const daftar = await Kelas.ambilSemuaByGuru(req.guru.id);
    res.json({ data: daftar, pesan: "Daftar kelas berhasil diambil" });
  } catch (err) {
    next(err);
  }
}

export async function buatKelas(req, res, next) {
  try {
    const { nama, tahunAjaran, tahun_ajaran } = req.body;
    if (!nama) {
      return res
        .status(400)
        .json({ data: null, pesan: "Nama kelas wajib diisi" });
    }

    const kodeGabung = await buatKodeGabungUnik();
    const kelas = await Kelas.simpan({
      guruId: req.guru.id,
      nama,
      tahunAjaran: tahunAjaran ?? tahun_ajaran ?? "2026/2027 · Ganjil",
      kodeGabung,
    });

    res.status(201).json({ data: kelas, pesan: "Kelas berhasil dibuat" });
  } catch (err) {
    next(err);
  }
}

export async function ubahKelas(req, res, next) {
  try {
    const { nama, tahunAjaran, tahun_ajaran } = req.body;
    const kelas = await Kelas.ubah(req.params.id, req.guru.id, {
      nama,
      tahunAjaran: tahunAjaran ?? tahun_ajaran,
    });

    if (!kelas) {
      return res
        .status(404)
        .json({ data: null, pesan: "Kelas tidak ditemukan" });
    }

    res.json({ data: kelas, pesan: "Kelas berhasil diperbarui" });
  } catch (err) {
    next(err);
  }
}

export async function hapusKelas(req, res, next) {
  try {
    const terhapus = await Kelas.hapus(req.params.id, req.guru.id);
    if (!terhapus) {
      return res
        .status(404)
        .json({ data: null, pesan: "Kelas tidak ditemukan" });
    }
    res.json({ data: null, pesan: "Kelas berhasil dihapus" });
  } catch (err) {
    next(err);
  }
}
