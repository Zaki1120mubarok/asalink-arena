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