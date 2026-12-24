import { Router } from "express";
import {
  createSiswa,
  deleteSiswa,
  getAllSiswa,
  getSiswaById,
  getSiswaGame,
  updateSiswa,
} from "../controllers/siswa.controller.js";
import { authGuru } from "../middleware/authGuru.js";

const router = Router();

router.get("/game", authGuru, getSiswaGame);
router.get("/", authGuru, getAllSiswa);
router.get("/:id", authGuru, getSiswaById);
router.post("/", authGuru, createSiswa);
router.put("/:id", authGuru, updateSiswa);
router.delete("/:id", authGuru, deleteSiswa);

export default router;