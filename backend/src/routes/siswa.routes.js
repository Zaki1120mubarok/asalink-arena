import { Router } from "express";
import { hapusSiswa, ubahSiswa } from "../controllers/siswa.controller.js";
import { authGuru } from "../middleware/authGuru.js";

const router = Router();

router.use(authGuru);
router.put("/:id", ubahSiswa);
router.delete("/:id", hapusSiswa);

export default router;
