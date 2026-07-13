import type { VercelRequest, VercelResponse } from "@vercel/node";
import express from "express";
import cors from "cors";
import "dotenv/config";
import { initSchema } from "../server/src/db.js";
import authRoutes from "../server/src/routes/auth.js";
import sessionRoutes from "../server/src/routes/sessions.js";
import settingsRoutes from "../server/src/routes/settings.js";
import challengeRoutes from "../server/src/routes/challenges.js";
import achievementRoutes from "../server/src/routes/achievements.js";

const app = express();
app.use(cors());
app.use(express.json());

let initialized = false;

async function ensureInit() {
  if (!initialized) {
    await initSchema();
    initialized = true;
  }
}

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/challenges", challengeRoutes);
app.use("/api/achievements", achievementRoutes);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  await ensureInit();
  return app(req as any, res as any);
}
