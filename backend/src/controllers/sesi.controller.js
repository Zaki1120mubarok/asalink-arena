import * as Sesi from "../models/sesi.model.js";

async function buatKodeRoomUnik() {
  let kode;
  do {
    kode = String(Math.floor(100000 + Math.random() * 900000));
  } while (await Sesi.cekKodeRoom(kode));
  return kode;
}

export async function daftarSesi(req, res, next) {
  try {
    const daftar = await Sesi.ambilSemuaByGuru(req.guru.id, req.query.status);
    res.json({ data: daftar, pesan: "Daftar sesi berhasil diambil" });
  } catch (err) {
    next(err);
  }
}

export async function buatSesi(req, res, next) {
  try {
    const {
      kuisId,
      kuis_id,
      kelasId,
      kelas_id,
      nama,
      template = "speed_clash",
      mode = "arena",
      status = "terjadwal",
      jadwal = null,
    } = req.body;

    const targetKuisId = kuisId ?? kuis_id;
    const targetKelasId = kelasId ?? kelas_id;

    if (!targetKuisId || !targetKelasId || !nama) {
      return res.status(400).json({
        data: null,
        pesan: "Nama sesi, kuis, dan kelas wajib diisi",
      });
    }

    const kodeRoom = await buatKodeRoomUnik();
    const sesi = await Sesi.simpan({
      guruId: req.guru.id,
      kuisId: targetKuisId,
      kelasId: targetKelasId,
      nama,
      template,
      mode,
      kodeRoom,
      status,
      jadwal,
    });

    res.status(201).json({
      data: { ...sesi, kodeRoom: sesi.kode_room },
      pesan: "Sesi berhasil dibuat",
    });
  } catch (err) {
    next(err);
  }
}

export async function ubahSesi(req, res, next) {
  try {
    const { nama, template, mode, status, jadwal } = req.body;
    const sesi = await Sesi.ubah(req.params.id, req.guru.id, {
      nama,
      template,
      mode,
      status,
      jadwal,
    });

    if (!sesi) {
      return res
        .status(404)
        .json({ data: null, pesan: "Sesi tidak ditemukan" });
    }

    res.json({ data: sesi, pesan: "Sesi berhasil diperbarui" });
  } catch (err) {
    next(err);
  }
}

export async function hapusSesi(req, res, next) {
  try {
    const terhapus = await Sesi.hapus(req.params.id, req.guru.id);
    if (!terhapus) {
      return res
        .status(404)
        .json({ data: null, pesan: "Sesi tidak ditemukan" });
    }
    res.json({ data: null, pesan: "Sesi berhasil dihapus" });
  } catch (err) {
    next(err);
  }
}
