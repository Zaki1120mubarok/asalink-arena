import { Router } from "express";
import {
  buatSesi,
  daftarSesi,
  hapusSesi,
  ubahSesi,
} from "../controllers/sesi.controller.js";
import { authGuru } from "../middleware/authGuru.js";

const router = Router();

router.use(authGuru);
router.get("/", daftarSesi);
router.post("/", buatSesi);
router.put("/:id", ubahSesi);
router.delete("/:id", hapusSesi);

export default router;
