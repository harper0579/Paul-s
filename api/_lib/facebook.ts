import { extractBearerToken, verifyBossToken } from "../../src/lib/bossAuth";

const GRAPH_VERSION = process.env.META_GRAPH_API_VERSION?.trim() || "v27.0";
const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_VERSION}`;

export interface ApiRequest {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
}

export interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (value: unknown) => void;
  end: () => void;
}

export function getHeader(req: ApiRequest, name: string): string | undefined {
  const value = req.headers?.[name.toLowerCase()] ?? req.headers?.[name];
  return Array.isArray(value) ? value[0] : value;
}

export function requireBossAuth(req: ApiRequest, res: ApiResponse): boolean {
  const secret = process.env.BOSS_SESSION_SECRET?.trim();
  const token = extractBearerToken(getHeader(req, "authorization"));
  if (!secret || !verifyBossToken(token, secret)) {
    res.status(401).json({ ok: false, error: "Boss's Quarters sign-in required." });
    return false;
  }
  return true;
}

export function getPageCredentials(): { pageId: string; pageAccessToken: string } | null {
  const pageId = process.env.FB_PAGE_ID?.trim();
  const pageAccessToken = process.env.FB_PAGE_ACCESS_TOKEN?.trim();
  if (!pageId || !pageAccessToken || pageAccessToken.length < 10) return null;
  return { pageId, pageAccessToken };
}

export function getRequestBody(req: ApiRequest): Record<string, unknown> {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === "string") {
    try {
      const parsed = JSON.parse(req.body);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}

export function getPath(req: ApiRequest): string {
  const raw = req.query?.path;
  const queryPath = Array.isArray(raw) ? raw.join("/") : raw;
  if (queryPath) return queryPath.replace(/^\/+|\/+$/g, "");
  const pathname = (req.url || "").split("?")[0];
  return pathname.replace(/^\/api\/facebook\/?/, "").replace(/^\/+|\/+$/g, "");
}

export async function graphRequest(
  path: string,
  init: RequestInit = {}
): Promise<{ response: Response; data: Record<string, unknown> }> {
  const response = await fetch(`${GRAPH_BASE}/${path.replace(/^\/+/, "")}`, init);
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  return { response, data };
}

export function graphError(data: Record<string, unknown>, fallback: string): string {
  const error = data.error;
  if (error && typeof error === "object" && typeof (error as { message?: unknown }).message === "string") {
    return (error as { message: string }).message;
  }
  return fallback;
}

export function cleanMessage(value: unknown): string {
  return typeof value === "string" ? value.trim().slice(0, 4000) : "";
}

export function cleanImageUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const image = value.trim();
  if (!image) return undefined;
  if (image.startsWith("data:image/")) return image.length <= 850_000 ? image : undefined;
  if (/^https:\/\//i.test(image)) return image.slice(0, 1000);
  const publicSite = process.env.PUBLIC_SITE_URL?.trim() || "https://paulroof.vercel.app";
  return `${publicSite.replace(/\/$/, "")}/${image.replace(/^\//, "")}`.slice(0, 1000);
}

export function buildPostRecord(input: {
  message: string;
  imageUrl?: string;
  scheduledFor?: string;
  metaPostId?: string;
  status: "published" | "scheduled";
}) {
  const now = new Date().toISOString();
  return {
    id: `${input.status === "published" ? "PUB" : "SCH"}-${Date.now().toString(36).toUpperCase().slice(-6)}`,
    message: input.message,
    imageUrl: input.imageUrl,
    scheduledFor: input.scheduledFor || now.slice(0, 16),
    createdAt: now,
    publishedAt: input.status === "published" ? now : undefined,
    status: input.status,
    metaPostId: input.metaPostId,
  };
}
