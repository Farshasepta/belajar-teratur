import { Router } from "express";
import { z } from "zod";
import { db } from "../db.js";
import { authMiddleware, AuthedRequest } from "../auth.js";

const router = Router();
router.use(authMiddleware);

const settingsSchema = z.object({
  daily_target_minutes: z.number().int().positive().max(1440).optional(),
  daily_target_sessions: z.number().int().positive().max(50).optional(),
  reminder_enabled: z.boolean().optional(),
  reminder_time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  theme: z.enum(["light", "dark"]).optional(),
  focus_duration: z.number().int().positive().max(180).optional(),
  break_duration: z.number().int().positive().max(60).optional(),
});

const DEFAULTS = {
  daily_target_minutes: 60,
  daily_target_sessions: 1,
  reminder_enabled: false,
  reminder_time: "19:00",
  theme: "light",
  focus_duration: 25,
  break_duration: 5,
};

async function ensureRow(userId: number): Promise<Record<string, unknown>> {
  const result = await db.execute({ sql: "SELECT * FROM settings WHERE user_id = ?", args: [userId] });
  let row = result.rows[0] as Record<string, unknown> | undefined;
  if (!row) {
    await db.execute({ sql: "INSERT INTO settings (user_id) VALUES (?)", args: [userId] });
    row = DEFAULTS as unknown as Record<string, unknown>;
  }
  return row;
}

router.get("/", async (req: AuthedRequest, res) => {
  const row = await ensureRow(req.userId!);
  const settings = { ...DEFAULTS, ...row };
  res.json({ settings });
});

router.put("/", async (req: AuthedRequest, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Data pengaturan tidak valid." });
  const data = parsed.data;
  await ensureRow(req.userId!);

  const assignments = Object.entries(data).map(([k, v]) => ({
    col: k,
    val: k === "reminder_enabled" ? (v ? 1 : 0) : v,
  }));
  if (assignments.length === 0) return res.status(400).json({ error: "Tidak ada data diubah." });

  const setClause = assignments.map((a) => `${a.col} = ?`).join(", ");
  const params = [...assignments.map((a) => a.val), req.userId!];
  await db.execute({ sql: `UPDATE settings SET ${setClause} WHERE user_id = ?`, args: params });

  const result = await db.execute({ sql: "SELECT * FROM settings WHERE user_id = ?", args: [req.userId!] });
  const row = result.rows[0];
  res.json({ settings: { ...DEFAULTS, ...row } });
});

export default router;
