import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "ganti-dengan-teks-acak";

export function authGuru(req, res, next) {
  const token = req.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token) {
    return res
      .status(401)
      .json({ data: null, pesan: "Autentikasi guru diperlukan" });
  }

  try {
    const guru = jwt.verify(token, JWT_SECRET);
    if (
      typeof guru !== "object" ||
      guru === null ||
      guru.peran !== "guru" ||
      !Number.isInteger(guru.id) ||
      guru.id <= 0
    ) {
      return res
        .status(401)
        .json({ data: null, pesan: "Token autentikasi guru tidak valid" });
    }

    req.guru = guru;
    return next();
  } catch (error) {
    if (
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.NotBeforeError
    ) {
      return res.status(401).json({
        data: null,
        pesan: "Token autentikasi guru tidak valid atau sudah kedaluwarsa",
      });
    }
    return next(error);
  }
}