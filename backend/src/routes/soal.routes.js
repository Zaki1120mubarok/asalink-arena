import { Router } from "express";
import {
  buatSoal,
  hapusSoal,
  ubahSoal,
} from "../controllers/soal.controller.js";
import { authGuru } from "../middleware/authGuru.js";

const router = Router();

router.use(authGuru);
router.post("/", buatSoal);
router.put("/:id", ubahSoal);
router.delete("/:id", hapusSoal);

export default router;
