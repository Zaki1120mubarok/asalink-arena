import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import authRoutes from "./routes/auth.routes.js";
import kuisRoutes from "./routes/kuis.routes.js";
import soalRoutes from "./routes/soal.routes.js";
import kelasRoutes from "./routes/kelas.routes.js";
import siswaRoutes from "./routes/siswa.routes.js";
import sesiRoutes from "./routes/sesi.routes.js";
import laporanRoutes from "./routes/laporan.routes.js";
import { errorHandler } from "./middleware/errorHandler.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
  })
);
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ data: { status: "online" }, pesan: "DOLAN REST API aktif" });
});

app.use("/api/auth", authRoutes);
app.use("/api/kuis", kuisRoutes);
app.use("/api/soal", soalRoutes);
app.use("/api/kelas", kelasRoutes);
app.use("/api/siswa", siswaRoutes);
app.use("/api/sesi", sesiRoutes);
app.use("/api/laporan", laporanRoutes);

app.use((_req, res) => {
  res.status(404).json({ data: null, pesan: "Endpoint tidak ditemukan" });
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server DOLAN API berjalan di http://localhost:${PORT}`);
});
