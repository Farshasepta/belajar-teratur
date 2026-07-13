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

router.get("/", (req: AuthedRequest, res) => {
  const rows = db
    .prepare("SELECT id, topic, started_at, duration_minutes, source FROM sessions WHERE user_id = ? ORDER BY started_at DESC")
    .all(req.userId!);
  res.json({ sessions: rows });
});

router.get("/day/:date", (req: AuthedRequest, res) => {
  const date = req.params.date;
  const rows = db
    .prepare("SELECT id, topic, started_at, duration_minutes, source FROM sessions WHERE user_id = ? AND date(started_at) = ? ORDER BY started_at")
    .all(req.userId!, date);
  res.json({ sessions: rows });
});

router.post("/", (req: AuthedRequest, res) => {
  const parsed = sessionSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Data sesi tidak valid." });
  const { topic, started_at, duration_minutes, source } = parsed.data;
  const info = db
    .prepare("INSERT INTO sessions (user_id, topic, started_at, duration_minutes, source) VALUES (?, ?, ?, ?, ?)")
    .run(req.userId!, topic, new Date(started_at).toISOString(), duration_minutes, source);
  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

router.put("/:id", (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const parsed = sessionSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Data sesi tidak valid." });
  const existing = db.prepare("SELECT id FROM sessions WHERE id = ? AND user_id = ?").get(id, req.userId!);
  if (!existing) return res.status(404).json({ error: "Sesi tidak ditemukan." });
  const { topic, started_at, duration_minutes, source } = parsed.data;
  db.prepare(
    `UPDATE sessions SET
       topic = COALESCE(?, topic),
       started_at = COALESCE(?, started_at),
       duration_minutes = COALESCE(?, duration_minutes),
       source = COALESCE(?, source)
     WHERE id = ? AND user_id = ?`
  ).run(
    topic ?? null,
    started_at ? new Date(started_at).toISOString() : null,
    duration_minutes ?? null,
    source ?? null,
    id,
    req.userId!
  );
  res.json({ ok: true });
});

router.delete("/:id", (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const info = db.prepare("DELETE FROM sessions WHERE id = ? AND user_id = ?").run(id, req.userId!);
  if (info.changes === 0) return res.status(404).json({ error: "Sesi tidak ditemukan." });
  res.json({ ok: true });
});

router.get("/streak", (req: AuthedRequest, res) => {
  res.json({ streak: computeStreak(req.userId!) });
});

export default router;
