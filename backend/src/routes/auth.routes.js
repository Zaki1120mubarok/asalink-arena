import { Router } from "express";
import { login, pairing } from "../controllers/auth.controller.js";
import { authGuru } from "../middleware/authGuru.js";

const router = Router();

router.post("/login", login);
router.post("/pairing", authGuru, pairing);

export default router;
