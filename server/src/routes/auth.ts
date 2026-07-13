import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "../db.js";
import { signToken, authMiddleware, AuthedRequest } from "../auth.js";

const router = Router();

const registerSchema = z.object({
  name: z.string().min(1).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(100),
});
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post("/register", (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Data tidak valid." });
  const { name, email, password } = parsed.data;

  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) return res.status(409).json({ error: "Email sudah terdaftar." });

  const hash = bcrypt.hashSync(password, 10);
  const info = db
    .prepare("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)")
    .run(name, email, hash);
  const userId = Number(info.lastInsertRowid);
  db.prepare(
    "INSERT INTO settings (user_id) VALUES (?)"
  ).run(userId);

  res.status(201).json({ token: signToken(userId), user: { id: userId, name, email } });
});

router.post("/login", (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Data tidak valid." });
  const { email, password } = parsed.data;

  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as
    | { id: number; name: string; email: string; password_hash: string; photo: string | null }
    | undefined;
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: "Email atau password salah." });
  }
  res.json({
    token: signToken(user.id),
    user: { id: user.id, name: user.name, email: user.email, photo: user.photo },
  });
});

router.get("/me", authMiddleware, (req: AuthedRequest, res) => {
  const userId = req.userId!;
  const user = db
    .prepare("SELECT id, name, email, photo FROM users WHERE id = ?")
    .get(userId) as { id: number; name: string; email: string; photo: string | null } | undefined;
  if (!user) return res.status(404).json({ error: "User tidak ditemukan." });
  res.json({ user });
});

router.put("/me", authMiddleware, (req: AuthedRequest, res) => {
  const userId = req.userId!;
  const schema = z.object({
    name: z.string().min(1).max(80).optional(),
    photo: z.string().max(500).nullable().optional(),
    password: z.string().min(6).max(100).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Data tidak valid." });
  const { name, photo, password } = parsed.data;

  const fields: string[] = [];
  const values: unknown[] = [];
  if (name !== undefined) { fields.push("name = ?"); values.push(name); }
  if (photo !== undefined) { fields.push("photo = ?"); values.push(photo); }
  if (password !== undefined) { fields.push("password_hash = ?"); values.push(bcrypt.hashSync(password, 10)); }
  if (fields.length === 0) return res.status(400).json({ error: "Tidak ada data diubah." });

  values.push(userId);
  db.prepare(`UPDATE users SET ${fields.join(", ")} WHERE id = ?`).run(...(values as (string | number)[]));
  const user = db
    .prepare("SELECT id, name, email, photo FROM users WHERE id = ?")
    .get(userId) as { id: number; name: string; email: string; photo: string | null };
  res.json({ user });
});

export default router;
