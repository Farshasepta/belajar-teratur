import { createClient } from "@libsql/client";
import "dotenv/config";

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url || !authToken) {
  throw new Error("TURSO_DATABASE_URL dan TURSO_AUTH_TOKEN harus di-set di environment variables");
}

export const db = createClient({ url, authToken });

export async function initSchema(): Promise<void> {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      photo TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS settings (
      user_id INTEGER PRIMARY KEY,
      daily_target_minutes INTEGER NOT NULL DEFAULT 60,
      daily_target_sessions INTEGER NOT NULL DEFAULT 1,
      reminder_enabled INTEGER NOT NULL DEFAULT 0,
      reminder_time TEXT DEFAULT '19:00',
      theme TEXT NOT NULL DEFAULT 'light',
      focus_duration INTEGER NOT NULL DEFAULT 25,
      break_duration INTEGER NOT NULL DEFAULT 5,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      topic TEXT NOT NULL,
      started_at TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      source TEXT NOT NULL DEFAULT 'manual',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS challenges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      goal_type TEXT NOT NULL,
      goal_value INTEGER NOT NULL,
      period_days INTEGER NOT NULL DEFAULT 7
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS user_challenges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      challenge_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      ended_at TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE
    )
  `);

  await db.execute(`CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id, started_at)`);
  await db.execute(`CREATE INDEX IF NOT EXISTS idx_user_challenges_user ON user_challenges(user_id, status)`);

  await seedChallenges();
}

async function seedChallenges(): Promise<void> {
  const countResult = await db.execute("SELECT COUNT(*) AS c FROM challenges");
  const count = Number(countResult.rows[0].c);
  if (count > 0) return;

  const items: [string, string, string, number, number][] = [
    ["Pemanasan 7 Hari", "Belajar minimal 30 menit setiap hari selama 7 hari berturut-turut.", "daily_minutes", 30, 7],
    ["Maraton Akhir Pekan", "Kumpulkan 120 menit belajar dalam satu minggu.", "weekly_minutes", 120, 7],
    ["Rajin 10 Sesi", "Selesaikan 10 sesi belajar dalam 14 hari.", "session_count", 10, 14],
    ["Fokus Sejam", "Belajar fokus 60 menit tanpa jeda dalam sehari.", "daily_minutes", 60, 1],
    ["Streak Master", "Pertahankan streak belajar 21 hari berturut-turut.", "streak_days", 21, 21],
  ];

  for (const [title, description, goal_type, goal_value, period_days] of items) {
    await db.execute({
      sql: `INSERT INTO challenges (title, description, goal_type, goal_value, period_days) VALUES (?, ?, ?, ?, ?)`,
      args: [title, description, goal_type, goal_value, period_days],
    });
  }
}
