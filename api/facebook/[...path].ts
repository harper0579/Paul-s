import {
  type ApiRequest,
  type ApiResponse,
  buildPostRecord,
  cleanImageUrl,
  cleanMessage,
  getPageCredentials,
  getPath,
  getRequestBody,
  graphError,
  graphRequest,
  requireBossAuth,
} from "../_lib/facebook";

function parseDataUrl(value: string): { mime: string; bytes: Uint8Array } | null {
  const match = value.match(/^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i);
  if (!match) return null;
  try {
    return { mime: match[1], bytes: Uint8Array.from(Buffer.from(match[2], "base64")) };
  } catch {
    return null;
  }
}

async function publishToPage(input: {
  pageId: string;
  pageAccessToken: string;
  message: string;
  imageUrl?: string;
  scheduledFor?: string;
}): Promise<{ postId: string; scheduled: boolean }> {
  const image = input.imageUrl ? parseDataUrl(input.imageUrl) : null;
  const scheduledTime = input.scheduledFor ? new Date(input.scheduledFor).getTime() : NaN;
  const now = Date.now();
  const scheduled = Number.isFinite(scheduledTime) &&
    scheduledTime >= now + 10 * 60_000 &&
    scheduledTime <= now + 30 * 86_400_000;
  const scheduledUnix = scheduled ? Math.floor(scheduledTime / 1000) : undefined;
  const endpoint = image || input.imageUrl ? `${input.pageId}/photos` : `${input.pageId}/feed`;

  let response: Response;
  let data: Record<string, unknown>;
  if (image) {
    const form = new FormData();
    form.append(
      "source",
      new Blob([image.bytes.buffer as ArrayBuffer], { type: image.mime }),
      "pauls-roofing.jpg"
    );
    form.append("caption", input.message);
    form.append("access_token", input.pageAccessToken);
    if (scheduledUnix) {
      form.append("published", "false");
      form.append("scheduled_publish_time", String(scheduledUnix));
    }
    ({ response, data } = await graphRequest(endpoint, { method: "POST", body: form }));
  } else {
    const body: Record<string, unknown> = {
      message: input.message,
      access_token: input.pageAccessToken,
    };
    if (input.imageUrl) body.url = input.imageUrl;
    if (scheduledUnix) {
      body.published = false;
      body.scheduled_publish_time = scheduledUnix;
    }
    ({ response, data } = await graphRequest(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }));
  }

  if (!response.ok) throw new Error(graphError(data, `Meta Graph API error ${response.status}`));
  const postId = typeof data.post_id === "string" ? data.post_id : typeof data.id === "string" ? data.id : "";
  if (!postId) throw new Error("Meta returned no post ID.");
  return { postId, scheduled };
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!requireBossAuth(req, res)) return;
  const credentials = getPageCredentials();
  if (!credentials) {
    res.status(503).json({ ok: false, error: "Facebook publishing is not configured on the server." });
    return;
  }

  const path = getPath(req);
  const body = getRequestBody(req);

  try {
    if (path === "verify" && req.method === "POST") {
      const { response, data } = await graphRequest(
        `${credentials.pageId}?fields=id,name,link&access_token=${encodeURIComponent(credentials.pageAccessToken)}`
      );
      if (!response.ok || typeof data.id !== "string") {
        res.status(400).json({ ok: false, error: graphError(data, `Facebook API error ${response.status}`) });
        return;
      }
      res.status(200).json({ ok: true, pageId: data.id, name: data.name || "Facebook Page", link: data.link || "" });
      return;
    }

    if (path === "post" && req.method === "POST") {
      const message = cleanMessage(body.message);
      if (!message) {
        res.status(400).json({ ok: false, error: "Post message is required." });
        return;
      }
      const imageUrl = cleanImageUrl(body.imageUrl);
      const result = await publishToPage({ ...credentials, message, imageUrl });
      const post = buildPostRecord({ message, imageUrl, metaPostId: result.postId, status: "published" });
      res.status(200).json({ ok: true, post, message: "Published live to your Facebook Page successfully!" });
      return;
    }

    if (path === "scheduled" && req.method === "GET") {
      res.status(200).json({ ok: true, posts: [] });
      return;
    }

    if (path === "scheduled" && req.method === "POST") {
      const message = cleanMessage(body.message);
      const scheduledFor = typeof body.scheduledFor === "string" ? body.scheduledFor.trim() : "";
      if (!message || !scheduledFor) {
        res.status(400).json({ ok: false, error: "Post message and schedule time are required." });
        return;
      }
      const scheduledTime = new Date(scheduledFor).getTime();
      if (!Number.isFinite(scheduledTime) || scheduledTime < Date.now() + 10 * 60_000 || scheduledTime > Date.now() + 30 * 86_400_000) {
        res.status(400).json({ ok: false, error: "Meta scheduling must be between 10 minutes and 30 days from now." });
        return;
      }
      const imageUrl = cleanImageUrl(body.imageUrl);
      const result = await publishToPage({ ...credentials, message, imageUrl, scheduledFor });
      const post = buildPostRecord({ message, imageUrl, scheduledFor, metaPostId: result.postId, status: "scheduled" });
      res.status(201).json({ ok: true, post, nativelyScheduled: true, message: "Scheduled directly on Meta." });
      return;
    }

    const publishMatch = path.match(/^scheduled\/([^/]+)\/publish$/);
    if (publishMatch && req.method === "POST") {
      res.status(400).json({ ok: false, error: "This serverless queue is Meta-native. Schedule the post again from the composer." });
      return;
    }

    if (path.match(/^scheduled\/[^/]+$/) && req.method === "DELETE") {
      res.status(200).json({ ok: true });
      return;
    }

    res.status(404).json({ ok: false, error: "Facebook API route not found." });
  } catch (error) {
    res.status(502).json({
      ok: false,
      error: error instanceof Error ? error.message : "Facebook publishing failed.",
    });
  }
}
