import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../config/db.js";
import * as Guru from "../models/guru.model.js";
import {
  getPengaturanGuru,
  simpanPengaturanGuru,
} from "../models/pengaturan.model.js";
import * as Smartboard from "../models/smartboard.model.js";

export async function login(req, res, next) {
  try {
    const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
    const password =
      typeof req.body?.password === "string" ? req.body.password : "";
    if (!email || !password) {
      return res
        .status(400)
        .json({ data: null, pesan: "Email dan kata sandi wajib diisi" });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res
        .status(400)
        .json({ data: null, pesan: "Masukkan alamat email yang valid" });
    }

    const guru = await Guru.cariByEmail(email);
    if (!guru) {
      return res
        .status(401)
        .json({ data: null, pesan: "Email atau kata sandi salah" });
    }

    const cocok = await bcrypt.compare(password, guru.password_hash);
    if (!cocok) {
      return res
        .status(401)
        .json({ data: null, pesan: "Email atau kata sandi salah" });
    }

    const token = jwt.sign(
      { id: guru.id, email: guru.email, nama: guru.nama, peran: "guru" },
      process.env.JWT_SECRET || "ganti-dengan-teks-acak",
      { expiresIn: "7d" }
    );

    res.json({
      data: {
        token,
        guru: {
          id: guru.id,
          nama: guru.nama,
          email: guru.email,
          mapel: guru.mapel,
          sekolah: guru.sekolah,
          avatarUrl: guru.avatarUrl,
        },
      },
      pesan: "Login guru berhasil",
    });
  } catch (err) {
    next(err);
  }
}

export async function getProfile(req, res, next) {
  try {
    const guru = await Guru.cariById(req.guru.id);
    if (!guru) {
      return res.status(404).json({ data: null, pesan: "Akun guru tidak ditemukan" });
    }
    res.json({ data: guru, pesan: "Profil guru berhasil diambil" });
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(req, res, next) {
  const nama = typeof req.body?.nama === "string" ? req.body.nama.trim() : "";
  const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
  const mapel = typeof req.body?.mapel === "string" ? req.body.mapel.trim() : "";
  const sekolah =
    typeof req.body?.sekolah === "string" ? req.body.sekolah.trim() : "";
  const avatarUrl =
    typeof req.body?.avatarUrl === "string" ? req.body.avatarUrl : "";

  if (!nama || nama.length > 100) {
    return res.status(400).json({ data: null, pesan: "Nama guru tidak valid" });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
    return res.status(400).json({ data: null, pesan: "Email tidak valid" });
  }
  if (mapel.length > 80 || sekolah.length > 150) {
    return res
      .status(400)
      .json({ data: null, pesan: "Mapel atau nama sekolah terlalu panjang" });
  }
  if (
    avatarUrl &&
    (!/^data:image\/(?:png|jpeg|webp);base64,/.test(avatarUrl) ||
      avatarUrl.length > 2_500_000)
  ) {
    return res.status(400).json({ data: null, pesan: "Foto profil tidak valid atau terlalu besar" });
  }

  try {
    const guru = await Guru.perbaruiProfil(req.guru.id, {
      nama,
      email,
      mapel: mapel || "Umum",
      sekolah,
      avatarUrl: avatarUrl || null,
    });
    res.json({ data: guru, pesan: "Profil guru berhasil diperbarui" });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ data: null, pesan: "Email sudah digunakan" });
    }
    next(error);
  }
}

export async function changePassword(req, res, next) {
  const currentPassword =
    typeof req.body?.currentPassword === "string"
      ? req.body.currentPassword
      : "";
  const newPassword =
    typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
  if (!currentPassword || newPassword.length < 8 || newPassword.length > 128) {
    return res.status(400).json({
      data: null,
      pesan: "Kata sandi lama wajib diisi dan kata sandi baru harus 8-128 karakter",
    });
  }

  try {
    const passwordHash = await Guru.cariPasswordHashById(req.guru.id);
    if (!passwordHash || !(await bcrypt.compare(currentPassword, passwordHash))) {
      return res.status(400).json({
        data: null,
        pesan: "Kata sandi lama tidak sesuai",
      });
    }
    const newPasswordHash = await bcrypt.hash(newPassword, 10);
    await Guru.perbaruiPassword(req.guru.id, newPasswordHash);
    res.json({
      data: { updated: true },
      pesan: "Kata sandi berhasil diperbarui",
    });
  } catch (error) {
    next(error);
  }
}

export async function getPreferences(req, res, next) {
  try {
    const preferences = await getPengaturanGuru(req.guru.id);
    res.json({
      data: preferences,
      pesan: "Pengaturan default berhasil diambil",
    });
  } catch (error) {
    next(error);
  }
}

export async function updatePreferences(req, res, next) {
  const rawClassId = req.body?.kelasDefaultId;
  const kelasDefaultId =
    rawClassId === null || rawClassId === ""
      ? null
      : Number(rawClassId);
  const mapelDefault =
    typeof req.body?.mapelDefault === "string"
      ? req.body.mapelDefault.trim()
      : "";
  const babDefault =
    typeof req.body?.babDefault === "string"
      ? req.body.babDefault.trim()
      : "";
  const jumlahSoalDefault = Number(req.body?.jumlahSoalDefault);
  const durasiDefault = Number(req.body?.durasiDefault);

  if (
    (kelasDefaultId !== null &&
      (!Number.isInteger(kelasDefaultId) || kelasDefaultId <= 0)) ||
    mapelDefault.length > 80 ||
    babDefault.length > 100 ||
    ![5, 10, 15, 20].includes(jumlahSoalDefault) ||
    ![15, 30, 45, 60].includes(durasiDefault)
  ) {
    return res.status(400).json({
      data: null,
      pesan: "Pengaturan default tidak valid",
    });
  }

  try {
    if (kelasDefaultId !== null) {
      const [classes] = await pool.execute(
        "SELECT id FROM kelas WHERE id = ? AND guru_id = ? LIMIT 1",
        [kelasDefaultId, req.guru.id]
      );
      if (!classes.length) {
        return res.status(404).json({
          data: null,
          pesan: "Kelas default tidak ditemukan",
        });
      }
    }
    const preferences = await simpanPengaturanGuru(req.guru.id, {
      kelasDefaultId,
      mapelDefault,
      babDefault,
      jumlahSoalDefault,
      durasiDefault,
    });
    res.json({
      data: preferences,
      pesan: "Pengaturan default berhasil disimpan",
    });
  } catch (error) {
    next(error);
  }
}

export async function pairing(req, res, next) {
  try {
    const { kodePairing, nama } = req.body;
    if (!kodePairing) {
      return res
        .status(400)
        .json({ data: null, pesan: "Kode pairing smartboard wajib diisi" });
    }

    const perangkat = await Smartboard.hubungkan({
      guruId: req.guru.id,
      nama,
      kodePairing: kodePairing.trim().toUpperCase(),
    });

    res.json({
      data: perangkat,
      pesan: "Smartboard berhasil terhubung",
    });
  } catch (err) {
    next(err);
  }
}