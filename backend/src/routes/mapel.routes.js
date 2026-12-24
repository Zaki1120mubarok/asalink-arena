import { Router } from "express";
import {
  createMapel,
  deleteMapel,
  getAllMapel,
} from "../controllers/mapel.controller.js";
import { authGuru } from "../middleware/authGuru.js";

const router = Router();

router.use(authGuru);
router.get("/", getAllMapel);
router.post("/", createMapel);
router.delete("/:id", deleteMapel);

export default router;
