// src/index.js
// Auth API — JWT + RBAC Demo
// Web Advanced Development — P9
//
// Endpoint:
//   POST /auth/register        → daftar user baru
//   POST /auth/login           → login, dapat JWT token
//
//   GET  /profile              → [LOGIN] lihat profil sendiri
//   GET  /users                → [ADMIN] list semua user
//   DELETE /users/:id          → [ADMIN] hapus user

const express   = require("express");
const bcrypt    = require("bcrypt");
const jwt       = require("jsonwebtoken");
const { PrismaClient } = require("@prisma/client");
const { authenticate, authorize } = require("./middleware/auth");

const app    = express();
const prisma = new PrismaClient();
const PORT   = process.env.PORT || 3000;

app.use(express.json());

// ════════════════════════════════════════════════════════════
//  AUTH ROUTES — tidak butuh token
// ════════════════════════════════════════════════════════════

// POST /auth/register
// Daftar user baru — role default "user"
app.post("/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ error: "name, email, dan password wajib diisi" });

    if (password.length < 6)
      return res.status(400).json({ error: "password minimal 6 karakter" });

    // Hash password sebelum disimpan ke DB
    // Angka 10 = salt rounds — makin tinggi makin aman tapi makin lambat
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword },
      // select: hanya return field yang aman — jangan return password!
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });

    res.status(201).json({ message: "Registrasi berhasil", user });
  } catch (e) {
    if (e.code === "P2002")
      return res.status(409).json({ error: "Email sudah dipakai" });
    res.status(500).json({ error: e.message });
  }
});

// POST /auth/login
// Login — kalau berhasil, return JWT token
app.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ error: "email dan password wajib diisi" });

    // Cari user berdasarkan email
    const user = await prisma.user.findUnique({ where: { email } });

    // Jangan kasih tahu apakah email-nya yang salah atau password-nya
    // Pesan error yang sama untuk keduanya — ini best practice keamanan
    if (!user)
      return res.status(401).json({ error: "Email atau password salah" });

    // Bandingkan password input dengan hash di DB
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid)
      return res.status(401).json({ error: "Email atau password salah" });

    // Buat JWT token
    // Payload: data yang disimpan di dalam token (bisa dibaca siapapun — jangan taruh data sensitif!)
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "1h" }
    );

    res.json({
      message: "Login berhasil",
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ════════════════════════════════════════════════════════════
//  PROTECTED ROUTES — butuh token (semua role)
// ════════════════════════════════════════════════════════════

// GET /profile
// Lihat profil sendiri — siapapun yang sudah login bisa akses
app.get("/profile", authenticate, async (req, res) => {
  try {
    // req.user diisi oleh middleware authenticate
    // berisi: { userId, email, role }
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });

    res.json(user);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ════════════════════════════════════════════════════════════
//  ADMIN ROUTES — butuh token + role admin
// ════════════════════════════════════════════════════════════

// GET /users
// List semua user — hanya admin
app.get("/users", authenticate, authorize("admin"), async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });
    res.json(users);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// DELETE /users/:id
// Hapus user — hanya admin, dan admin tidak bisa hapus dirinya sendiri
app.delete("/users/:id", authenticate, authorize("admin"), async (req, res) => {
  try {
    const id = parseInt(req.params.id);

    if (isNaN(id))
      return res.status(400).json({ error: "id harus berupa angka" });

    // Admin tidak boleh hapus dirinya sendiri
    if (id === req.user.userId)
      return res.status(400).json({ error: "Tidak bisa menghapus akun sendiri" });

    await prisma.user.delete({ where: { id } });
    res.status(204).send();
  } catch (e) {
    if (e.code === "P2025")
      return res.status(404).json({ error: "User tidak ditemukan" });
    res.status(500).json({ error: e.message });
  }
});

// ── Start ─────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅ Auth API running on http://localhost:${PORT}`);
  console.log(``);
  console.log(`  PUBLIC`);
  console.log(`  POST   /auth/register`);
  console.log(`  POST   /auth/login`);
  console.log(``);
  console.log(`  PROTECTED (butuh token)`);
  console.log(`  GET    /profile`);
  console.log(``);
  console.log(`  ADMIN ONLY`);
  console.log(`  GET    /users`);
  console.log(`  DELETE /users/:id`);
});
