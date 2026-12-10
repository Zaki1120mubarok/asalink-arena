import jwt from "jsonwebtoken";

export function authGuru(req, res, next) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return res
      .status(401)
      .json({ data: null, pesan: "Token guru wajib disertakan" });
  }

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(
      token,
      process.env.JWT_SECRET || "ganti-dengan-teks-acak"
    );
    if (payload.peran !== "guru") {
      return res
        .status(403)
        .json({ data: null, pesan: "Akses khusus akun guru" });
    }
    req.guru = payload;
    next();
  } catch {
    return res
      .status(401)
      .json({ data: null, pesan: "Token guru tidak valid atau kedaluwarsa" });
  }
}

export default authGuru;
