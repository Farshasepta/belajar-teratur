import type { VercelRequest, VercelResponse } from "@vercel/node";

const TOKEN_KEY = "bt_token";

function getToken(req: VercelRequest): string | undefined {
  return req.headers.authorization?.replace("Bearer ", "");
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { method, query, body, headers } = req;
  const path = query.path ? (Array.isArray(query.path) ? query.path.join("/") : query.path) : "";

  // Forward to Express server running locally or in another service
  // For now, return basic health check
  if (path === "health") {
    return res.json({ ok: true, timestamp: new Date().toISOString() });
  }

  // For full API functionality, you need to either:
  // 1. Run Express server separately (Railway, Render, etc.)
  // 2. Convert all routes to Vercel Serverless Functions

  return res.status(501).json({
    error: "API not fully configured for Vercel yet",
    message: "Please deploy backend separately or configure Vercel integration",
  });
}
