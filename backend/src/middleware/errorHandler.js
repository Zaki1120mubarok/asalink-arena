export function errorHandler(err, req, res, _next) {
  console.error("[API ERROR]", err);
  const status = err.status || 500;
  res.status(status).json({
    data: null,
    pesan: err.message || "Terjadi kesalahan pada server",
  });
}
