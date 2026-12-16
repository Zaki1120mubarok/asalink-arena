import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import * as Guru from "../models/guru.model.js";
import * as Smartboard from "../models/smartboard.model.js";

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res
        .status(400)
        .json({ data: null, pesan: "Email dan kata sandi wajib diisi" });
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
        },
      },
      pesan: "Login guru berhasil",
    });
  } catch (err) {
    next(err);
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
