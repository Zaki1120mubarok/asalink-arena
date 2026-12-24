import { Router } from "express";
import {
  buatSesiGame,
  buatSesiEsai,
  buatSesiPilihanGanda,
  buatSesiSpinning,
  buatSesiTts,
  deleteSesi,
  gabungSesi,
  getDaftarSesi,
  getDetailSesi,
  getHostSesi,
  getPesertaSesi,
  getStatePeserta,
  getStatusSesi,
  kirimJawaban,
  mulaiSesiGame,
  restartSesi,
  updateSesi,
} from "../controllers/sesi.controller.js";
import { authGuru } from "../middleware/authGuru.js";

const router = Router();

router.post("/game", authGuru, buatSesiGame);
router.get("/game", authGuru, getDaftarSesi);
router.get("/game/:kode/detail", authGuru, getDetailSesi);
router.get("/game/:kode/host", authGuru, getHostSesi);
router.post("/game/mode/pilihan-ganda", authGuru, buatSesiPilihanGanda);
router.post("/game/mode/essay", authGuru, buatSesiEsai);
router.post("/game/mode/crossword", authGuru, buatSesiTts);
router.post("/game/mode/spinning", authGuru, buatSesiSpinning);
router.get("/game/:kode", getStatusSesi);
router.get("/game/:kode/peserta", getPesertaSesi);
router.post("/game/:kode/peserta", gabungSesi);
router.post("/game/:kode/mulai", mulaiSesiGame);
router.post("/game/:kode/restart", authGuru, restartSesi);
router.put("/game/:kode", authGuru, updateSesi);
router.delete("/game/:kode", authGuru, deleteSesi);
router.get("/game/:kode/peserta/:pesertaId", getStatePeserta);
router.post("/game/:kode/peserta/:pesertaId/jawaban", kirimJawaban);

export default router;