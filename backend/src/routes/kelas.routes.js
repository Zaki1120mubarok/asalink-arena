import { Router } from "express";
import {
  buatKelas,
  daftarKelas,
  hapusKelas,
  ubahKelas,
} from "../controllers/kelas.controller.js";
import {
  daftarSiswaKelas,
  tambahSiswa,
} from "../controllers/siswa.controller.js";
import { authGuru } from "../middleware/authGuru.js";

const router = Router();

router.use(authGuru);
router.get("/", daftarKelas);
router.post("/", buatKelas);
router.put("/:id", ubahKelas);
router.delete("/:id", hapusKelas);
router.get("/:id/siswa", daftarSiswaKelas);
router.post("/:id/siswa", tambahSiswa);

export default router;
