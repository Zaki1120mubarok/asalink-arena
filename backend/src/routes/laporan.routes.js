import { Router } from "express";
import {
  laporanKelas,
  getLaporanLengkap,
  tambahLaporan,
  hapusLaporan,
} from "../controllers/laporan.controller.js";
import { authGuru } from "../middleware/authGuru.js";

const router = Router();

router.use(authGuru);

// Route bawaan Zaki
router.get("/kelas/:id", laporanKelas);

// Route lengkap fitur Anda
router.get("/", getLaporanLengkap);
router.post("/", tambahLaporan);
router.delete("/:id", hapusLaporan);

export default router;