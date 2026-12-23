import { Router } from "express";
import {
  buatSesiGame,
  buatSesiEsai,
  buatSesiPilihanGanda,
  buatSesiSpinning,
  buatSesiTts,
  gabungSesi,
  getPesertaSesi,
  getStatePeserta,
  getStatusSesi,
  kirimJawaban,
  mulaiSesiGame,
} from "../controllers/sesi.controller.js";

const router = Router();

router.post("/game", buatSesiGame);
router.post("/game/mode/pilihan-ganda", buatSesiPilihanGanda);
router.post("/game/mode/essay", buatSesiEsai);
router.post("/game/mode/crossword", buatSesiTts);
router.post("/game/mode/spinning", buatSesiSpinning);
router.get("/game/:kode", getStatusSesi);
router.get("/game/:kode/peserta", getPesertaSesi);
router.post("/game/:kode/peserta", gabungSesi);
router.post("/game/:kode/mulai", mulaiSesiGame);
router.get("/game/:kode/peserta/:pesertaId", getStatePeserta);
router.post("/game/:kode/peserta/:pesertaId/jawaban", kirimJawaban);

export default router;