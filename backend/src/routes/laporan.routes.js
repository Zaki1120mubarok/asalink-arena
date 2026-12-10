<<<<<<< HEAD
const express = require("express");
const router = express.router();
const laporancontroller = require("../controllers/laporancontroller");

// mengambil semua data laporan (mendukung query ?kelas=xi ipa 1)
router.get("/", laporancontroller.getlaporanlengkap);

// mengambil detail laporan berdasarkan id
router.get("/:id", laporancontroller.getdetaillaporan);

// menambahkan data laporan baru
router.post("/", laporancontroller.tambahlaporan);

// menghapus data laporan
router.delete("/:id", laporancontroller.hapuslaporan);

module.exports = router;
=======
﻿import { Router } from "express";
import { laporanKelas } from "../controllers/laporan.controller.js";
import { authGuru } from "../middleware/authGuru.js";

const router = Router();

router.use(authGuru);
router.get("/kelas/:id", laporanKelas);

export default router;
>>>>>>> 7a6001575794db42f7626fe0d338791f6db93720
