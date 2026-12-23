import { Router } from "express";
import { getSiswaGame } from "../controllers/siswa.controller.js";

const router = Router();

router.get("/game", getSiswaGame);

export default router;