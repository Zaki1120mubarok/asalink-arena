import { Router } from "express";
import {
  buatKuis,
  daftarKuis,
  detailKuis,
  hapusKuis,
  ubahKuis,
} from "../controllers/kuis.controller.js";
import { authGuru } from "../middleware/authGuru.js";

const router = Router();

router.use(authGuru);
router.get("/", daftarKuis);
router.post("/", buatKuis);
router.get("/:id", detailKuis);
router.put("/:id", ubahKuis);
router.delete("/:id", hapusKuis);

export default router;
