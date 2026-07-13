import { Router } from "express";
import { z } from "zod";
import { db } from "../db.js";
import { authMiddleware, AuthedRequest } from "../auth.js";
import { computeStreak, getDailyBuckets, isoDateOffset, summarize } from "../stats.js";

const router = Router();
router.use(authMiddleware);

const periodSchema = z.object({ period: z.enum(["week", "month", "year"]).default("week") });
const trendSchema = z.object({ days: z.coerce.number().int().positive().max(365).default(7) });

const periodDays: Record<string, number> = { week: 7, month: 30, year: 365 };

router.get("/summary", (req: AuthedRequest, res) => {
  const parsed = periodSchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: "Periode tidak valid." });
  const n = periodDays[parsed.data.period];
  const from = isoDateOffset(-(n - 1));
  const to = isoDateOffset(0);
  const cur = summarize(req.userId!, from, to);

  const prevFrom = isoDateOffset(-(2 * n - 1));
  const prevTo = isoDateOffset(-n);
  const prev = summarize(req.userId!, prevFrom, prevTo);

  res.json({
    period: parsed.data.period,
    current: cur,
    previous: prev,
    delta_minutes: cur.total_minutes - prev.total_minutes,
  });
});

router.get("/trend", (req: AuthedRequest, res) => {
  const parsed = trendSchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: "Parameter tidak valid." });
  const days = parsed.data.days;
  const from = isoDateOffset(-(days - 1));
  const to = isoDateOffset(0);
  const buckets = getDailyBuckets(req.userId!, from, to);

  // fill missing days with zeros
  const map = new Map(buckets.map((b) => [b.date, b]));
  const series = [];
  for (let i = 0; i < days; i++) {
    const d = isoDateOffset(-(days - 1 - i));
    const b = map.get(d) || { date: d, total_minutes: 0, session_count: 0 };
    series.push(b);
  }
  res.json({ trend: series });
});

router.get("/dashboard", (req: AuthedRequest, res) => {
  const userId = req.userId!;
  const today = isoDateOffset(0);
  const todaySessions = db
    .prepare(
      "SELECT id, topic, started_at, duration_minutes, source FROM sessions WHERE user_id = ? AND date(started_at) = ? ORDER BY started_at"
    )
    .all(userId, today);
  const todaySummary = summarize(userId, today, today);
  const settings = db.prepare("SELECT * FROM settings WHERE user_id = ?").get(userId) as
    | { daily_target_minutes: number; daily_target_sessions: number }
    | undefined;
  const target = settings || { daily_target_minutes: 60, daily_target_sessions: 1 };

  res.json({
    date: today,
    sessions: todaySessions,
    total_minutes: todaySummary.total_minutes,
    session_count: todaySummary.session_count,
    target_minutes: target.daily_target_minutes,
    target_sessions: target.daily_target_sessions,
    progress_minutes: target.daily_target_minutes
      ? Math.min(100, Math.round((todaySummary.total_minutes / target.daily_target_minutes) * 100))
      : 0,
    streak: computeStreak(userId),
  });
});

export default router;
