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
export function getDailyBuckets(userId: number, from: string, to: string): DayBucket[] {
  const rows = db
    .prepare(
      `SELECT date(started_at) AS date, SUM(duration_minutes) AS total_minutes, COUNT(*) AS session_count
       FROM sessions WHERE user_id = ? AND date(started_at) BETWEEN ? AND ?
       GROUP BY date(started_at) ORDER BY date(started_at)`
    )
    .all(userId, from, to) as unknown as DayBucket[];
  return rows;
}

/** Current streak: consecutive days (ending today or yesterday) with >=1 session. */
export function computeStreak(userId: number): number {
  const rows = db
    .prepare(`SELECT DISTINCT date(started_at) AS d FROM sessions WHERE user_id = ? ORDER BY d DESC`)
    .all(userId) as { d: string }[];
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

export function summarize(userId: number, from: string, to: string): PeriodSummary {
  const row = db
    .prepare(
      `SELECT COALESCE(SUM(duration_minutes),0) AS total_minutes, COUNT(*) AS session_count
       FROM sessions WHERE user_id = ? AND date(started_at) BETWEEN ? AND ?`
    )
    .get(userId, from, to) as unknown as PeriodSummary;
  return row;
}

export function isoDateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return dayKey(d);
}
