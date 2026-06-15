// src/middleware/auth.js
// Web Advanced Development — P9
//
// Dua middleware:
//   authenticate  — cek apakah request punya token JWT yang valid
//   authorize     — cek apakah user punya role yang diizinkan

const jwt = require("jsonwebtoken");

// ── authenticate ─────────────────────────────────────────────
// Dipasang di route yang butuh login.
// Cara pakai: app.get("/profile", authenticate, handler)
//
// Kalau token valid → simpan payload ke req.user, lanjut ke handler
// Kalau tidak ada / invalid → 401
function authenticate(req, res, next) {
  // Token dikirim di header: Authorization: Bearer <token>
  const authHeader = req.headers["authorization"];

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Token tidak ada — login dulu" });
  }

  const token = authHeader.split(" ")[1]; // ambil bagian setelah "Bearer "

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    // payload berisi: { userId, email, role, iat, exp }
    req.user = payload;
    next(); // lanjut ke handler berikutnya
  } catch (e) {
    // Token expired atau tampered
    return res.status(401).json({ error: "Token tidak valid atau sudah expired" });
  }
}

// ── authorize ─────────────────────────────────────────────────
// Dipasang SETELAH authenticate. Cek role user.
// Cara pakai: app.delete("/users/:id", authenticate, authorize("admin"), handler)
//
// Menerima satu atau lebih role yang diizinkan:
//   authorize("admin")           → hanya admin
//   authorize("admin", "user")   → semua role boleh (sama dengan hanya authenticate)
function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Akses ditolak — hanya ${roles.join("/")} yang bisa mengakses endpoint ini`,
      });
    }
    next();
  };
}

module.exports = { authenticate, authorize };
