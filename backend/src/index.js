import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import sesiRoutes from "./routes/sesi.routes.js";
import laporanRoutes from "./routes/laporan.routes.js";
import siswaRoutes from "./routes/siswa.routes.js";
import kelasRoutes from "./routes/kelas.routes.js";
import soalRoutes from "./routes/soal.routes.js";
import mapelRoutes from "./routes/mapel.routes.js";
import authRoutes from "./routes/auth.routes.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { hapusSesiLama } from "./models/sesi.model.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
  })
);
app.use(express.json({ limit: "3mb" }));

app.get("/", (_req, res) => {
  res.json({ data: { status: "online" }, pesan: "DOLAN REST API aktif" });
});

app.use("/api/sesi", sesiRoutes);
app.use("/api/laporan", laporanRoutes);
app.use("/api/siswa", siswaRoutes);
app.use("/api/kelas", kelasRoutes);
app.use("/api/soal", soalRoutes);
app.use("/api/mapel", mapelRoutes);
app.use("/api/auth", authRoutes);

app.use((_req, res) => {
  res.status(404).json({ data: null, pesan: "Endpoint tidak ditemukan" });
});

app.use(errorHandler);

setInterval(() => {
  hapusSesiLama().catch((error) => console.error("Gagal menghapus sesi lama:", error));
}, 60 * 60 * 1000).unref();

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server DOLAN API berjalan di http://localhost:${PORT}`);
});