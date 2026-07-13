import { Router } from "express";
import { db } from "../db.js";
import { authMiddleware, AuthedRequest } from "../auth.js";
import { computeStreak, isoDateOffset, summarize, getDailyBuckets } from "../stats.js";

const router = Router();
router.use(authMiddleware);

interface ChallengeDef {
  id: number;
  title: string;
  description: string | null;
  goal_type: string;
  goal_value: number;
  period_days: number;
}

async function progressFor(userId: number, c: ChallengeDef): Promise<{ current: number; goal: number; done: boolean }> {
  const from = isoDateOffset(-(c.period_days - 1));
  const to = isoDateOffset(0);
  switch (c.goal_type) {
    case "daily_minutes": {
      const buckets = await getDailyBuckets(userId, from, to);
      const qualifyingDays = buckets.filter((b) => b.total_minutes >= c.goal_value).length;
      return { current: qualifyingDays, goal: c.period_days, done: qualifyingDays >= c.period_days };
    }
    case "weekly_minutes": {
      const s = await summarize(userId, from, to);
      return { current: s.total_minutes, goal: c.goal_value, done: s.total_minutes >= c.goal_value };
    }
    case "session_count": {
      const s = await summarize(userId, from, to);
      return { current: s.session_count, goal: c.goal_value, done: s.session_count >= c.goal_value };
    }
    case "streak_days": {
      const streak = await computeStreak(userId);
      return { current: streak, goal: c.goal_value, done: streak >= c.goal_value };
    }
    default:
      return { current: 0, goal: c.goal_value, done: false };
  }
}

async function autoCloseExpiredChallenges(userId: number): Promise<void> {
  const result = await db.execute({
    sql: `SELECT uc.id, uc.challenge_id, uc.started_at, c.period_days, c.goal_type, c.goal_value
       FROM user_challenges uc JOIN challenges c ON c.id = uc.challenge_id
       WHERE uc.user_id = ? AND uc.status = 'active'`,
    args: [userId],
  });
  const rows = result.rows as unknown as { id: number; challenge_id: number; started_at: string; period_days: number; goal_type: string; goal_value: number }[];

  const now = new Date();

  for (const r of rows) {
    const started = new Date(r.started_at);
    const endDate = new Date(started.getTime() + r.period_days * 86400000);
    if (now < endDate) continue;

    const p = await progressFor(userId, {
      id: r.challenge_id,
      title: "",
      description: null,
      goal_type: r.goal_type,
      goal_value: r.goal_value,
      period_days: r.period_days,
    });
    await db.execute({
      sql: "UPDATE user_challenges SET status = ?, ended_at = datetime('now') WHERE id = ?",
      args: [p.done ? "completed" : "failed", r.id],
    });
  }
}

router.get("/catalog", async (req: AuthedRequest, res) => {
  await autoCloseExpiredChallenges(req.userId!);
  const challengesResult = await db.execute("SELECT * FROM challenges ORDER BY id");
  const challenges = challengesResult.rows as unknown as ChallengeDef[];
  const joinedResult = await db.execute({
    sql: "SELECT challenge_id FROM user_challenges WHERE user_id = ? AND status = 'active'",
    args: [req.userId!],
  });
  const activeIds = new Set(joinedResult.rows.map((j: any) => j.challenge_id));
  res.json({
    challenges: challenges.map((c) => ({ ...c, joined: activeIds.has(c.id) })),
  });
});

router.get("/", async (req: AuthedRequest, res) => {
  await autoCloseExpiredChallenges(req.userId!);
  const status = (req.query.status as string) || "all";
  let sql = `SELECT uc.*, c.title, c.description, c.goal_type, c.goal_value, c.period_days
             FROM user_challenges uc JOIN challenges c ON c.id = uc.challenge_id
             WHERE uc.user_id = ?`;
  const params: unknown[] = [req.userId!];
  if (status !== "all") {
    sql += " AND uc.status = ?";
    params.push(status);
  }
  sql += " ORDER BY uc.started_at DESC";
  const result = await db.execute({ sql, args: params as (string | number)[] });
  const rows = result.rows as unknown as (ChallengeDef & { status: string; started_at: string })[];
  const enriched = [];
  for (const r of rows) {
    const p = await progressFor(req.userId!, r);
    enriched.push({ ...r, ...p });
  }
  res.json({ challenges: enriched });
});

router.post("/:id/join", async (req: AuthedRequest, res) => {
  const challengeId = Number(req.params.id);
  const existing = await db.execute({
    sql: "SELECT id FROM user_challenges WHERE user_id = ? AND challenge_id = ? AND status = 'active'",
    args: [req.userId!, challengeId],
  });
  if (existing.rows.length > 0) return res.status(409).json({ error: "Sudah mengikuti challenge ini." });
  await db.execute({
    sql: "INSERT INTO user_challenges (user_id, challenge_id, status) VALUES (?, ?, 'active')",
    args: [req.userId!, challengeId],
  });
  res.status(201).json({ ok: true });
});

router.post("/:id/leave", async (req: AuthedRequest, res) => {
  await db.execute({
    sql: "UPDATE user_challenges SET status = 'abandoned', ended_at = datetime('now') WHERE user_id = ? AND challenge_id = ? AND status = 'active'",
    args: [req.userId!, Number(req.params.id)],
  });
  res.json({ ok: true });
});

export default router;
