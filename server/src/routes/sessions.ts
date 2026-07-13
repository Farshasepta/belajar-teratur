import { Router } from "express";
import { z } from "zod";
import { db } from "../db.js";
import { authMiddleware, AuthedRequest } from "../auth.js";
import { computeStreak, getDailyBuckets } from "../stats.js";

const router = Router();
router.use(authMiddleware);

const sessionSchema = z.object({
  topic: z.string().min(1).max(120),
  started_at: z.string().datetime().or(z.string().refine((s) => !Number.isNaN(Date.parse(s)))),
  duration_minutes: z.number().int().positive().max(1440),
  source: z.enum(["manual", "timer"]).default("manual"),
});

router.get("/", async (req: AuthedRequest, res) => {
  const result = await db.execute({
    sql: "SELECT id, topic, started_at, duration_minutes, source FROM sessions WHERE user_id = ? ORDER BY started_at DESC",
    args: [req.userId!],
  });
  res.json({ sessions: result.rows });
});

router.get("/day/:date", async (req: AuthedRequest, res) => {
  const date = req.params.date;
  const result = await db.execute({
    sql: "SELECT id, topic, started_at, duration_minutes, source FROM sessions WHERE user_id = ? AND date(started_at) = ? ORDER BY started_at",
    args: [req.userId!, date],
  });
  res.json({ sessions: result.rows });
});

router.post("/", async (req: AuthedRequest, res) => {
  const parsed = sessionSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Data sesi tidak valid." });
  const { topic, started_at, duration_minutes, source } = parsed.data;
  const info = await db.execute({
    sql: "INSERT INTO sessions (user_id, topic, started_at, duration_minutes, source) VALUES (?, ?, ?, ?, ?)",
    args: [req.userId!, topic, new Date(started_at).toISOString(), duration_minutes, source],
  });
  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

router.put("/:id", async (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const parsed = sessionSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Data sesi tidak valid." });
  const existing = await db.execute({ sql: "SELECT id FROM sessions WHERE id = ? AND user_id = ?", args: [id, req.userId!] });
  if (existing.rows.length === 0) return res.status(404).json({ error: "Sesi tidak ditemukan." });
  const { topic, started_at, duration_minutes, source } = parsed.data;
  await db.execute({
    sql: `UPDATE sessions SET
       topic = COALESCE(?, topic),
       started_at = COALESCE(?, started_at),
       duration_minutes = COALESCE(?, duration_minutes),
       source = COALESCE(?, source)
     WHERE id = ? AND user_id = ?`,
    args: [
      topic ?? null,
      started_at ? new Date(started_at).toISOString() : null,
      duration_minutes ?? null,
      source ?? null,
      id,
      req.userId!,
    ],
  });
  res.json({ ok: true });
});

router.delete("/:id", async (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const info = await db.execute({ sql: "DELETE FROM sessions WHERE id = ? AND user_id = ?", args: [id, req.userId!] });
  if (info.rowsAffected === 0) return res.status(404).json({ error: "Sesi tidak ditemukan." });
  res.json({ ok: true });
});

router.get("/streak", async (req: AuthedRequest, res) => {
  const streak = await computeStreak(req.userId!);
  res.json({ streak });
});

export default router;
