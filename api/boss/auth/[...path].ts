import {
  type ApiRequest,
  type ApiResponse,
  getHeader,
  getRequestBody,
} from "../../_lib/facebook";
import {
  extractBearerToken,
  signBossToken,
  verifyBossToken,
} from "../../../src/lib/bossAuth";

function authenticated(req: ApiRequest): boolean {
  const secret = process.env.BOSS_SESSION_SECRET?.trim();
  return Boolean(secret && verifyBossToken(extractBearerToken(getHeader(req, "authorization")), secret));
}

function pathOf(req: ApiRequest): string {
  const raw = req.query?.path;
  const path = Array.isArray(raw) ? raw.join("/") : raw;
  return path || (req.url || "").split("?")[0].replace(/^\/api\/boss\/auth\/?/, "");
}

export default function handler(req: ApiRequest, res: ApiResponse) {
  const secret = process.env.BOSS_SESSION_SECRET?.trim();
  const configuredPassword = process.env.BOSS_PASSWORD?.trim();
  const path = pathOf(req);

  if (!secret || !configuredPassword) {
    res.status(503).json({ ok: false, error: "Boss authentication is not configured on the server." });
    return;
  }

  if (path === "status" && req.method === "GET") {
    res.status(200).json({
      ok: true,
      setupRequired: false,
      authenticated: authenticated(req),
      envConfigured: true,
    });
    return;
  }

  if (path === "login" && req.method === "POST") {
    const body = getRequestBody(req);
    const password = typeof body.password === "string" ? body.password : "";
    if (password.length === 0 || password !== configuredPassword) {
      res.status(401).json({ ok: false, error: "Incorrect password." });
      return;
    }
    res.status(200).json({ ok: true, token: signBossToken(secret) });
    return;
  }

  if (path === "setup" && req.method === "POST") {
    res.status(409).json({ ok: false, error: "Boss authentication is managed by the BOSS_PASSWORD environment variable." });
    return;
  }

  if (path === "change-password" && req.method === "POST") {
    if (!authenticated(req)) {
      res.status(401).json({ ok: false, error: "Boss's Quarters sign-in required." });
      return;
    }
    res.status(409).json({ ok: false, error: "Change BOSS_PASSWORD in the hosting provider, then redeploy." });
    return;
  }

  res.status(404).json({ ok: false, error: "Authentication route not found." });
}
