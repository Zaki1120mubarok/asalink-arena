import { Router } from "express";
import { getLaporan } from "../controllers/laporan.controller.js";

const router = Router();

router.get("/", getLaporan);

export default router;