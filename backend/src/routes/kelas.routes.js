import { Router } from "express";
import {
  createKelas,
  deleteKelas,
  getAllKelas,
  getKelasById,
  updateKelas,
} from "../controllers/kelas.controller.js";
import { authGuru } from "../middleware/authGuru.js";

const router = Router();

router.use(authGuru);
router.get("/", getAllKelas);
router.get("/:id", getKelasById);
router.post("/", createKelas);
router.put("/:id", updateKelas);
router.delete("/:id", deleteKelas);

export default router;