import express from "express";
import { PrismaClient } from "@prisma/client";
import { verifyToken } from "../middlewares/authMiddleware.js";
import { questionSchema } from "../validators/schemas.js";

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/questions - Ambil semua bank soal
router.get("/", verifyToken, async (req, res, next) => {
  try {
    const questions = await prisma.question.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        author: { select: { id: true, nama: true } },
      },
    });

    // Format agar sesuai struktur state di frontend React
    const formatted = questions.map((q) => ({
      id: q.id,
      mapel: q.mapel,
      bab: q.bab,
      tipe: q.tipe,
      bloom: q.bloom,
      kesulitan: q.kesulitan,
      durasi: q.durasi,
      teks: q.teks,
      opsi: { A: q.opsiA, B: q.opsiB, C: q.opsiC, D: q.opsiD },
      kunci: q.kunci,
      pembahasan: q.pembahasan,
      reviewed: q.reviewed,
      pembuat: q.author.nama,
    }));

    res.json({ status: "success", data: formatted });
  } catch (err) {
    next(err);
  }
});

// POST /api/questions - Tambah soal baru
router.post("/", verifyToken, async (req, res, next) => {
  try {
    const parsed = questionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        status: "error",
        message: "Data soal tidak valid",
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const { mapel, bab, tipe, bloom, kesulitan, durasi, teks, opsi, kunci, pembahasan } =
      parsed.data;

    const created = await prisma.question.create({
      data: {
        mapel,
        bab,
        tipe,
        bloom,
        kesulitan,
        durasi,
        teks,
        opsiA: opsi.A,
        opsiB: opsi.B,
        opsiC: opsi.C,
        opsiD: opsi.D,
        kunci,
        pembahasan,
        reviewed: true,
        authorId: req.user.id,
      },
    });

    res.status(201).json({
      status: "success",
      message: "Soal berhasil disimpan",
      data: {
        ...created,
        opsi: { A: created.opsiA, B: created.opsiB, C: created.opsiC, D: created.opsiD },
      },
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/questions/:id - Hapus soal (Proteksi IDOR)
router.delete("/:id", verifyToken, async (req, res, next) => {
  try {
    const questionId = Number(req.params.id);
    if (Number.isNaN(questionId)) {
      return res.status(400).json({ status: "error", message: "ID soal tidak valid." });
    }

    const question = await prisma.question.findUnique({ where: { id: questionId } });
    if (!question) {
      return res.status(404).json({ status: "error", message: "Soal tidak ditemukan." });
    }

    // Pastikan hanya pembuat soal yang dapat menghapus
    if (question.authorId !== req.user.id) {
      return res.status(403).json({
        status: "error",
        message: "Anda tidak memiliki izin menghapus soal ini.",
      });
    }

    await prisma.question.delete({ where: { id: questionId } });
    res.json({ status: "success", message: "Soal berhasil dihapus." });
  } catch (err) {
    next(err);
  }
});

export default router;