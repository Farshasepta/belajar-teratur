import { db } from "./db.js";

function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10); // YYYY-MM-DD
}

export interface DayBucket {
  date: string;
  total_minutes: number;
  session_count: number;
}

/** Return per-day totals for a user between two ISO dates (inclusive). */
export async function getDailyBuckets(userId: number, from: string, to: string): Promise<DayBucket[]> {
  const result = await db.execute({
    sql: `SELECT date(started_at) AS date, SUM(duration_minutes) AS total_minutes, COUNT(*) AS session_count
       FROM sessions WHERE user_id = ? AND date(started_at) BETWEEN ? AND ?
       GROUP BY date(started_at) ORDER BY date(started_at)`,
    args: [userId, from, to],
  });
  return result.rows as unknown as DayBucket[];
}

/** Current streak: consecutive days (ending today or yesterday) with >=1 session. */
export async function computeStreak(userId: number): Promise<number> {
  const result = await db.execute({
    sql: `SELECT DISTINCT date(started_at) AS d FROM sessions WHERE user_id = ? ORDER BY d DESC`,
    args: [userId],
  });
  const rows = result.rows as unknown as { d: string }[];
  if (rows.length === 0) return 0;

  const daySet = new Set(rows.map((r) => r.d));
  const today = new Date();
  // allow streak to count if last activity is today or yesterday
  const last = rows[0].d;
  const todayKey = dayKey(today);
  const yesterdayKey = dayKey(new Date(today.getTime() - 86400000));
  if (last !== todayKey && last !== yesterdayKey) return 0;

  let streak = 0;
  let cursor = new Date(last + "T00:00:00Z");
  while (daySet.has(dayKey(cursor))) {
    streak++;
    cursor = new Date(cursor.getTime() - 86400000);
  }
  return streak;
}

export interface PeriodSummary {
  total_minutes: number;
  session_count: number;
}

export async function summarize(userId: number, from: string, to: string): Promise<PeriodSummary> {
  const result = await db.execute({
    sql: `SELECT COALESCE(SUM(duration_minutes),0) AS total_minutes, COUNT(*) AS session_count
       FROM sessions WHERE user_id = ? AND date(started_at) BETWEEN ? AND ?`,
    args: [userId, from, to],
  });
  return result.rows[0] as unknown as PeriodSummary;
}

export function isoDateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return dayKey(d);
}
