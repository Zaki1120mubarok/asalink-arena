import { Router } from "express";
import {
  deleteLaporan,
  getLaporan,
  updateLaporan,
} from "../controllers/laporan.controller.js";
import { authGuru } from "../middleware/authGuru.js";

const router = Router();

router.get("/", authGuru, getLaporan);
router.put("/:id", authGuru, updateLaporan);
router.delete("/:id", authGuru, deleteLaporan);

export default router;