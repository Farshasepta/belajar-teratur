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

function ensureRow(userId: number): Record<string, unknown> {
  let row = db.prepare("SELECT * FROM settings WHERE user_id = ?").get(userId) as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    db.prepare("INSERT INTO settings (user_id) VALUES (?)").run(userId);
    row = DEFAULTS as unknown as Record<string, unknown>;
  }
  return row;
}

router.get("/", (req: AuthedRequest, res) => {
  const row = ensureRow(req.userId!);
  const settings = { ...DEFAULTS, ...row };
  res.json({ settings });
});

router.put("/", (req: AuthedRequest, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Data pengaturan tidak valid." });
  const data = parsed.data;
  ensureRow(req.userId!);

  const assignments = Object.entries(data).map(([k, v]) => ({
    col: k,
    val: k === "reminder_enabled" ? (v ? 1 : 0) : v,
  }));
  if (assignments.length === 0) return res.status(400).json({ error: "Tidak ada data diubah." });

  const setClause = assignments.map((a) => `${a.col} = ?`).join(", ");
  const params = [...assignments.map((a) => a.val), req.userId!] as (string | number)[];
  db.prepare(`UPDATE settings SET ${setClause} WHERE user_id = ?`).run(...params);

  const row = db.prepare("SELECT * FROM settings WHERE user_id = ?").get(req.userId!);
  res.json({ settings: { ...DEFAULTS, ...row } });
});

export default router;
