import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import authRoutes from "./routes/authRoutes.js";
import questionRoutes from "./routes/questionRoutes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// 1. Amankan HTTP Headers
app.use(helmet());

// 2. Batasi akses CORS hanya untuk origin frontend React
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// 3. Batasi ukuran body JSON maksimal 10kb (anti payload flooding)
app.use(express.json({ limit: "10kb" }));

// 4. Rate Limiter umum & khusus login (anti brute-force)
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 menit
  max: 150,
  message: { status: "error", message: "Terlalu banyak permintaan, coba lagi nanti." },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15, // Maksimal 15 percobaan login/register per 15 menit
  message: { status: "error", message: "Terlalu banyak percobaan login. Tunggu 15 menit." },
});

app.use("/api", generalLimiter);
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/questions", questionRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "ASALink Arena Secure API" });
});

// 5. Global Error Handler (menyembunyikan detail stack trace server)
app.use((err, req, res, next) => {
  console.error("[SERVER ERROR]:", err.message);
  res.status(500).json({
    status: "error",
    message: "Terjadi kesalahan internal pada server.",
  });
});

app.listen(PORT, () => {
  console.log(`Server ASALink Arena berjalan aman di http://localhost:${PORT}`);
});