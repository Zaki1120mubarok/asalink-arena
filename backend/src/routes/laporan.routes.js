import { Router } from "express";
import { laporanKelas } from "../controllers/laporan.controller.js";
import { authGuru } from "../middleware/authGuru.js";

const router = Router();

router.use(authGuru);
router.get("/kelas/:id", laporanKelas);

export default router;
