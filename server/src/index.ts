import express from "express";
import cors from "cors";
import "dotenv/config";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { initSchema } from "./db.js";
import authRoutes from "./routes/auth.js";
import sessionRoutes from "./routes/sessions.js";
import settingsRoutes from "./routes/settings.js";
import challengeRoutes from "./routes/challenges.js";
import achievementRoutes from "./routes/achievements.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

async function main() {
  await initSchema();

  const app = express();
  app.use(cors({ origin: CLIENT_ORIGIN }));
  app.use(express.json());

  app.get("/api/health", (_req, res) => res.json({ ok: true }));
  app.use("/api/auth", authRoutes);
  app.use("/api/sessions", sessionRoutes);
  app.use("/api/settings", settingsRoutes);
  app.use("/api/challenges", challengeRoutes);
  app.use("/api/achievements", achievementRoutes);

  // Serve client build in production (if present)
  const clientBuild = resolve(__dirname, "..", "..", "client", "dist");
  if (existsSync(clientBuild)) {
    app.use(express.static(clientBuild));
    app.get("/*", (_req, res) => res.sendFile(resolve(clientBuild, "index.html")));
  }

  app.listen(PORT, () => {
    console.log(`Belajar Teratur API running on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
