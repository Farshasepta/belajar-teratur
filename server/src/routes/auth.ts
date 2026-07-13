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

router.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Data tidak valid." });
  const { name, email, password } = parsed.data;

  const existing = await db.execute({ sql: "SELECT id FROM users WHERE email = ?", args: [email] });
  if (existing.rows.length > 0) return res.status(409).json({ error: "Email sudah terdaftar." });

  const hash = bcrypt.hashSync(password, 10);
  const info = await db.execute({
    sql: "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
    args: [name, email, hash],
  });
  const userId = Number(info.lastInsertRowid);
  await db.execute({ sql: "INSERT INTO settings (user_id) VALUES (?)", args: [userId] });

  res.status(201).json({ token: signToken(userId), user: { id: userId, name, email } });
});

router.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Data tidak valid." });
  const { email, password } = parsed.data;

  const result = await db.execute({ sql: "SELECT * FROM users WHERE email = ?", args: [email] });
  const user = result.rows[0] as unknown as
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

router.get("/me", authMiddleware, async (req: AuthedRequest, res) => {
  const userId = req.userId!;
  const result = await db.execute({ sql: "SELECT id, name, email, photo FROM users WHERE id = ?", args: [userId] });
  const user = result.rows[0] as unknown as { id: number; name: string; email: string; photo: string | null } | undefined;
  if (!user) return res.status(404).json({ error: "User tidak ditemukan." });
  res.json({ user });
});

router.put("/me", authMiddleware, async (req: AuthedRequest, res) => {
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
  await db.execute({ sql: `UPDATE users SET ${fields.join(", ")} WHERE id = ?`, args: values as (string | number)[] });
  const result = await db.execute({ sql: "SELECT id, name, email, photo FROM users WHERE id = ?", args: [userId] });
  const user = result.rows[0] as unknown as { id: number; name: string; email: string; photo: string | null };
  res.json({ user });
});

export default router;
