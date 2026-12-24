import { Router } from "express";
import {
  getProfile,
  getPreferences,
  login,
  pairing,
  changePassword,
  updateProfile,
  updatePreferences,
} from "../controllers/auth.controller.js";
import { authGuru } from "../middleware/authGuru.js";

const router = Router();

router.post("/login", login);
router.get("/me", authGuru, getProfile);
router.put("/profile", authGuru, updateProfile);
router.put("/password", authGuru, changePassword);
router.get("/preferences", authGuru, getPreferences);
router.put("/preferences", authGuru, updatePreferences);
router.post("/pairing", authGuru, pairing);

export default router;