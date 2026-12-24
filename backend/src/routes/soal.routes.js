import { Router } from "express";
import {
  createMultipleSoal,
  createSoal,
  deleteSoal,
  getAllSoal,
  updateSoal,
} from "../controllers/soal.controller.js";
import { authGuru } from "../middleware/authGuru.js";

const router = Router();

router.use(authGuru);
router.get("/", getAllSoal);
router.post("/bulk", createMultipleSoal);
router.post("/", createSoal);
router.put("/:id", updateSoal);
router.delete("/:id", deleteSoal);

export default router;