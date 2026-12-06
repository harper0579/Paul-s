import crypto from "node:crypto";
import dotenv from "dotenv";
import express, {
  type NextFunction as ExpressNextFunction,
  type Request as ExpressRequest,
  type Response as ExpressResponse,
} from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { ARTICLES } from "./src/data/articles";
import { SERVICE_AREAS } from "./src/data/siteContent";
import {
  extractBearerToken,
  hashPassword,
  signBossToken,
  validateNewPassword,
  verifyBossToken,
  verifyConstantTimePlaintext,
  verifyPasswordHash,
  type StoredBossCredential,
} from "./src/lib/bossAuth";
import {
  buildQuoteHtmlBody,
  buildQuoteReferenceId,
  buildQuoteSubject,
  buildQuoteTextBody,
  buildResendAttachments,
  cleanField,
  validateQuotePayload,
  type QuoteRecord,
} from "./src/lib/quoteEmail";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, ".env.development.local") });
dotenv.config({ path: path.resolve(__dirname, ".env") });

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(__dirname, "data");
const QUOTES_FILE = path.join(DATA_DIR, "quotes.json");
const NEWSLETTER_FILE = path.join(DATA_DIR, "newsletter.json");
const SCHEDULED_POSTS_FILE = path.join(DATA_DIR, "scheduled-posts.json");
const BOSS_AUTH_FILE = path.join(DATA_DIR, "boss-auth.json");
const BOSS_SESSION_SECRET =
  process.env.BOSS_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString("hex");
const RECIPIENT_EMAIL =
  process.env.QUOTE_RECIPIENT_EMAIL_2?.trim() ||
  process.env.QUOTE_RECIPIENT_EMAIL?.trim() ||
  "paulcarey802@gmail.com";

const loginFailures = new Map<string, { count: number; resetAt: number }>();

function getEnvBossPassword(): string {
  return process.env.BOSS_PASSWORD?.trim() || "";
}

function getEnvFbToken(): string | undefined {
  const token = process.env.FB_PAGE_ACCESS_TOKEN?.trim();
  if (!token || token === "." || token.length < 10) return undefined;
  return token;
}

function readBossCredential(): StoredBossCredential | null {
  try {
    if (!fs.existsSync(BOSS_AUTH_FILE)) return null;
    const raw = fs.readFileSync(BOSS_AUTH_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<StoredBossCredential>;
    if (
      typeof parsed?.salt === "string" &&
      typeof parsed?.hash === "string" &&
      parsed.salt.length > 0 &&
      parsed.hash.length > 0
    ) {
      return {
        salt: parsed.salt,
        hash: parsed.hash,
        createdAt: typeof parsed.createdAt === "string" ? parsed.createdAt : new Date().toISOString(),
        updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function isBossRequestAuthenticated(req: ExpressRequest): boolean {
  const token = extractBearerToken(req.headers.authorization);
  return verifyBossToken(token, BOSS_SESSION_SECRET);
}

function requireBossAuth(req: ExpressRequest, res: ExpressResponse, next: ExpressNextFunction): void {
  if (!isBossRequestAuthenticated(req)) {
    res.status(401).json({ ok: false, error: "Boss's Quarters sign-in required." });
    return;
  }
  next();
}

export type LeadStatus = "new" | "contacted" | "quoted" | "archived";

interface StoredQuoteRecord extends Partial<QuoteRecord> {
  id: string;
  urgency: "standard" | "emergency";
  projectType: string;
  roofType: string;
  description: string;
  name: string;
  phone: string;
  email: string;
  town: string;
  emailDispatched: boolean;
  createdAt: string;
  status?: LeadStatus;
  notes?: string;
}

interface NewsletterSubscriber {
  id: string;
  email: string;
  source: string;
  createdAt: string;
}

interface ScheduledFacebookPost {
  id: string;
  message: string;
  imageUrl?: string;
  scheduledFor: string;
  createdAt: string;
  status: "scheduled" | "published" | "failed";
  metaPostId?: string;
  publishedAt?: string;
  error?: string;
}

function readJsonArray<T>(filePath: string): T[] {
  try {
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeJsonArray<T>(filePath: string, items: T[], maxItems = 500): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(items.slice(0, maxItems), null, 2), "utf8");
}

function readQuotes(): StoredQuoteRecord[] {
  return readJsonArray<StoredQuoteRecord>(QUOTES_FILE).map((item) => ({
    ...item,
    status: item.status || "new",
  }));
}

function writeQuote(record: StoredQuoteRecord): void {
  const existing = readQuotes();
  existing.unshift({ ...record, status: record.status || "new" });
  writeJsonArray(QUOTES_FILE, existing, 500);
}

function readSubscribers(): NewsletterSubscriber[] {
  return readJsonArray<NewsletterSubscriber>(NEWSLETTER_FILE);
}

function saveSubscriber(entry: NewsletterSubscriber): { duplicate: boolean } {
  const existing = readSubscribers();
  const normalized = entry.email.toLowerCase();
  if (existing.some((item) => item.email.toLowerCase() === normalized)) {
    return { duplicate: true };
  }
  existing.unshift(entry);
  writeJsonArray(NEWSLETTER_FILE, existing, 2000);
  return { duplicate: false };
}

function readScheduledPosts(): ScheduledFacebookPost[] {
  return readJsonArray<ScheduledFacebookPost>(SCHEDULED_POSTS_FILE);
}

function writeScheduledPosts(posts: ScheduledFacebookPost[]): void {
  writeJsonArray(SCHEDULED_POSTS_FILE, posts, 200);
}

function resolvePublicImageUrl(imageUrl?: string): string | undefined {
  if (!imageUrl || typeof imageUrl !== "string") return undefined;
  const trimmed = imageUrl.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("/")) {
    return `https://paulroof.vercel.app${trimmed}`;
  }
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(trimmed)) {
    return trimmed.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i, "https://paulroof.vercel.app");
  }
  return trimmed;
}

function parseDataUrlImage(dataUrl: string): { mime: string; buffer: Buffer } | null {
  const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) return null;
  const mime = match[1].toLowerCase() === "image/jpg" ? "image/jpeg" : match[1].toLowerCase();
  return { mime, buffer: Buffer.from(match[2], "base64") };
}

function sanitizeImageInput(imageUrl: unknown): string | undefined {
  if (typeof imageUrl !== "string") return undefined;
  const trimmed = imageUrl.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("data:image/")) {
    return trimmed.length <= 850_000 ? trimmed : undefined;
  }
  return trimmed.slice(0, 500);
}

async function publishToMetaGraph(params: {
  message: string;
  imageUrl?: string;
  pageId: string;
  pageAccessToken: string;
  scheduledFor?: string;
}): Promise<{ postId: string; nativelyScheduled: boolean }> {
  const { message, imageUrl, pageId, pageAccessToken, scheduledFor } = params;
  const inlineImage = imageUrl?.startsWith("data:image/") ? parseDataUrlImage(imageUrl) : null;
  const resolvedImage = inlineImage ? undefined : resolvePublicImageUrl(imageUrl);

  let scheduledPublishTime: number | undefined;
  if (scheduledFor) {
    const targetMs = new Date(scheduledFor).getTime();
    const nowSec = Math.floor(Date.now() / 1000);
    const targetSec = Math.floor(targetMs / 1000);
    // Meta Graph API requires scheduled_publish_time to be between 10 mins and 30 days in the future
    if (Number.isFinite(targetSec) && targetSec >= nowSec + 600 && targetSec <= nowSec + 30 * 86400) {
      scheduledPublishTime = targetSec;
    }
  }

  const isPhotoPost = Boolean(inlineImage || resolvedImage);
  const endpoint = isPhotoPost
    ? `https://graph.facebook.com/v19.0/${encodeURIComponent(pageId)}/photos`
    : `https://graph.facebook.com/v19.0/${encodeURIComponent(pageId)}/feed`;

  let fbRes: Response;
  if (inlineImage) {
    const form = new FormData();
    const ext = inlineImage.mime.split("/")[1] || "jpg";
    form.append("source", new Blob([new Uint8Array(inlineImage.buffer)], { type: inlineImage.mime }), `job-photo.${ext}`);
    form.append("caption", message);
    form.append("access_token", pageAccessToken);
    if (scheduledPublishTime) {
      form.append("published", "false");
      form.append("scheduled_publish_time", String(scheduledPublishTime));
    }
    fbRes = await fetch(endpoint, { method: "POST", body: form });
  } else {
    const bodyData: Record<string, unknown> = resolvedImage
      ? { url: resolvedImage, caption: message, access_token: pageAccessToken }
      : { message, access_token: pageAccessToken };

    if (scheduledPublishTime) {
      bodyData.published = false;
      bodyData.scheduled_publish_time = scheduledPublishTime;
    }

    fbRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bodyData),
    });
  }

  const fbData = (await fbRes.json().catch(() => ({}))) as {
    id?: string;
    post_id?: string;
    error?: { message?: string };
  };
  if (!fbRes.ok) {
    throw new Error(fbData?.error?.message || `Facebook API error ${fbRes.status}`);
  }
  return {
    postId: fbData.id || fbData.post_id || "published",
    nativelyScheduled: Boolean(scheduledPublishTime),
  };
}

async function dispatchToEmail(record: QuoteRecord): Promise<boolean> {
  const subject = buildQuoteSubject(record);
  const textBody = buildQuoteTextBody(record);
  const htmlBody = buildQuoteHtmlBody(record);

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL || "Paul's Roofing Website <onboarding@resend.dev>",
        to: [RECIPIENT_EMAIL],
        reply_to: record.email || undefined,
        subject,
        text: textBody,
        html: htmlBody,
        attachments: buildResendAttachments(record.photos),
      }),
    });
    if (!res.ok) {
      throw new Error(`Resend HTTP ${res.status}`);
    }
    return true;
  }

  const web3formsKey = process.env.WEB3FORMS_ACCESS_KEY?.trim();
  if (web3formsKey) {
    const res = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        access_key: web3formsKey,
        subject,
        from_name: record.name,
        email: record.email || RECIPIENT_EMAIL,
        replyto: record.email || undefined,
        to: RECIPIENT_EMAIL,
        message: textBody,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      throw new Error(`Web3Forms error: ${data?.message || res.status}`);
    }
    return true;
  }

  const formspreeEndpoint = process.env.FORMSPREE_ENDPOINT?.trim();
  if (formspreeEndpoint) {
    const res = await fetch(formspreeEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        _subject: subject,
        _replyto: record.email || undefined,
        referenceId: record.id,
        urgency: record.urgency,
        name: record.name,
        phone: record.phone,
        email: record.email,
        town: record.town,
        projectType: record.projectType,
        roofType: record.roofType,
        description: record.description,
      }),
    });
    if (!res.ok) {
      throw new Error(`Formspree HTTP ${res.status}`);
    }
    return true;
  }

  return false;
}

async function processDueScheduledPosts() {
  const token = getEnvFbToken();
  const pid = process.env.FB_PAGE_ID?.trim();
  if (!token || !pid) return;

  const posts = readScheduledPosts();
  const now = Date.now();
  let changed = false;

  for (const post of posts) {
    if (post.status !== "scheduled" || post.metaPostId) continue;
    const dueMs = new Date(post.scheduledFor).getTime();
    if (!Number.isFinite(dueMs) || dueMs > now) continue;

    try {
      const result = await publishToMetaGraph({
        message: post.message,
        imageUrl: post.imageUrl,
        pageId: pid,
        pageAccessToken: token,
      });
      post.status = "published";
      post.metaPostId = result.postId;
      post.publishedAt = new Date().toISOString();
      post.error = undefined;
      changed = true;
    } catch (err) {
      post.status = "failed";
      post.error = err instanceof Error ? err.message : "Auto-publish failed";
      changed = true;
    }
  }

  if (changed) {
    writeScheduledPosts(posts);
  }
}

async function startServer() {
  const app = express();
  // Allow up to 2mb so quote requests with downscaled photos succeed
  app.use(express.json({ limit: "2mb" }));

  app.get("/sitemap.xml", (_req, res) => {
    const protocol = _req.protocol || "https";
    const host = _req.get("host") || "paulroofs.com";
    const baseUrl = `${protocol}://${host}`;

    const staticRoutes = [
      { path: "", changefreq: "daily", priority: "1.0" },
      { path: "/services", changefreq: "weekly", priority: "0.9" },
      { path: "/winter-help", changefreq: "weekly", priority: "0.9" },
      { path: "/our-work", changefreq: "weekly", priority: "0.8" },
      { path: "/about", changefreq: "weekly", priority: "0.8" },
      { path: "/blog", changefreq: "daily", priority: "0.9" },
      { path: "/quote", changefreq: "weekly", priority: "0.9" },
      { path: "/sitemap", changefreq: "monthly", priority: "0.5" },
    ];

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

    for (const route of staticRoutes) {
      xml += `  <url>\n`;
      xml += `    <loc>${baseUrl}${route.path}</loc>\n`;
      xml += `    <changefreq>${route.changefreq}</changefreq>\n`;
      xml += `    <priority>${route.priority}</priority>\n`;
      xml += `  </url>\n`;
    }

    for (const article of ARTICLES) {
      xml += `  <url>\n`;
      xml += `    <loc>${baseUrl}/blog/${article.id}</loc>\n`;
      if (article.date) xml += `    <lastmod>${article.date}</lastmod>\n`;
      xml += `    <changefreq>weekly</changefreq>\n`;
      xml += `    <priority>0.8</priority>\n`;
      xml += `  </url>\n`;
    }

    for (const _area of SERVICE_AREAS) {
      xml += `  <url>\n`;
      xml += `    <loc>${baseUrl}/about#areas</loc>\n`;
      xml += `    <changefreq>monthly</changefreq>\n`;
      xml += `    <priority>0.7</priority>\n`;
      xml += `  </url>\n`;
    }

    xml += `</urlset>`;

    res.header("Content-Type", "application/xml; charset=utf-8");
    res.send(xml);
  });

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "pauls-roofing", recipient: RECIPIENT_EMAIL });
  });

  app.get("/api/boss/auth/status", (req, res) => {
    const envConfigured = Boolean(getEnvBossPassword());
    const hasStored = Boolean(readBossCredential());
    res.json({
      ok: true,
      setupRequired: !envConfigured && !hasStored,
      authenticated: isBossRequestAuthenticated(req),
      envConfigured,
    });
  });

  app.post("/api/boss/auth/setup", (req, res) => {
    if (getEnvBossPassword() || readBossCredential()) {
      res.status(409).json({
        ok: false,
        error: "A Boss's Quarters password has already been set.",
      });
      return;
    }

    const { password, confirmPassword } = req.body ?? {};
    const validated = validateNewPassword(password, confirmPassword);
    if (!validated.ok) {
      res.status(400).json({ ok: false, error: validated.error });
      return;
    }

    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const { salt, hash } = hashPassword(validated.password);
      const record: StoredBossCredential = {
        salt,
        hash,
        createdAt: new Date().toISOString(),
      };
      fs.writeFileSync(BOSS_AUTH_FILE, JSON.stringify(record, null, 2), {
        encoding: "utf8",
        flag: "wx",
        mode: 0o600,
      });
      const token = signBossToken(BOSS_SESSION_SECRET);
      res.status(201).json({ ok: true, token });
    } catch (err) {
      const code = (err as NodeJS.ErrnoException | undefined)?.code;
      if (code === "EEXIST") {
        res.status(409).json({
          ok: false,
          error: "A Boss's Quarters password has already been set.",
        });
        return;
      }
      res.status(500).json({ ok: false, error: "Could not save password right now." });
    }
  });

  app.post("/api/boss/auth/login", (req, res) => {
    const clientIp = req.ip || "local";
    const now = Date.now();
    const record = loginFailures.get(clientIp);
    if (record && record.resetAt > now && record.count >= 10) {
      res.status(429).json({
        ok: false,
        error: "Too many failed attempts. Please wait a few minutes and try again.",
      });
      return;
    }

    const { password } = req.body ?? {};
    if (typeof password !== "string" || !password || password.length > 128) {
      res.status(400).json({ ok: false, error: "Enter your password." });
      return;
    }

    const envPassword = getEnvBossPassword();
    let valid = false;

    if (envPassword) {
      valid = verifyConstantTimePlaintext(password, envPassword);
    } else {
      const stored = readBossCredential();
      if (!stored) {
        res.status(409).json({
          ok: false,
          error: "No Boss's Quarters password has been set yet.",
        });
        return;
      }
      valid = verifyPasswordHash(password, stored);
    }

    if (!valid) {
      const nextCount = record && record.resetAt > now ? record.count + 1 : 1;
      loginFailures.set(clientIp, {
        count: nextCount,
        resetAt: record && record.resetAt > now ? record.resetAt : now + 15 * 60_000,
      });
      res.status(401).json({ ok: false, error: "Incorrect password." });
      return;
    }

    loginFailures.delete(clientIp);
    const token = signBossToken(BOSS_SESSION_SECRET);
    res.json({ ok: true, token });
  });

  app.post("/api/boss/auth/change-password", requireBossAuth, (req, res) => {
    if (getEnvBossPassword()) {
      res.status(400).json({
        ok: false,
        error: "Password is controlled by the BOSS_PASSWORD environment setting.",
      });
      return;
    }

    const { currentPassword, newPassword, confirmPassword } = req.body ?? {};
    if (typeof currentPassword !== "string" || !currentPassword) {
      res.status(400).json({ ok: false, error: "Enter your current password." });
      return;
    }

    const stored = readBossCredential();
    if (!stored || !verifyPasswordHash(currentPassword, stored)) {
      res.status(401).json({ ok: false, error: "Current password is incorrect." });
      return;
    }

    const validated = validateNewPassword(newPassword, confirmPassword);
    if (!validated.ok) {
      res.status(400).json({ ok: false, error: validated.error });
      return;
    }

    try {
      const { salt, hash } = hashPassword(validated.password);
      const updated: StoredBossCredential = {
        salt,
        hash,
        createdAt: stored.createdAt,
        updatedAt: new Date().toISOString(),
      };
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(BOSS_AUTH_FILE, JSON.stringify(updated, null, 2), {
        encoding: "utf8",
        mode: 0o600,
      });
      const token = signBossToken(BOSS_SESSION_SECRET);
      res.json({ ok: true, token });
    } catch {
      res.status(500).json({ ok: false, error: "Could not update password." });
    }
  });

  app.get("/api/quotes", requireBossAuth, (_req, res) => {
    const quotes = readQuotes().map((q) => ({
      ...q,
      photosCount: Array.isArray(q.photos) ? q.photos.length : 0,
      photos: undefined,
    }));
    res.json({ ok: true, quotes });
  });

  app.patch("/api/quotes/:id", requireBossAuth, (req, res) => {
    const { id } = req.params;
    const body = req.body ?? {};
    const allowedStatuses: LeadStatus[] = ["new", "contacted", "quoted", "archived"];
    const nextStatus = allowedStatuses.includes(body.status) ? (body.status as LeadStatus) : undefined;
    const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 1000) : undefined;

    const existing = readQuotes();
    const idx = existing.findIndex((q) => q.id === id);
    if (idx === -1) {
      res.status(404).json({ ok: false, error: "Quote request not found." });
      return;
    }

    if (nextStatus) existing[idx].status = nextStatus;
    if (notes !== undefined) existing[idx].notes = notes;
    writeJsonArray(QUOTES_FILE, existing, 500);
    res.json({ ok: true, quote: existing[idx] });
  });

  app.delete("/api/quotes/:id", requireBossAuth, (req, res) => {
    const { id } = req.params;
    const existing = readQuotes();
    const filtered = existing.filter((q) => q.id !== id);
    if (filtered.length === existing.length) {
      res.status(404).json({ ok: false, error: "Quote request not found." });
      return;
    }
    writeJsonArray(QUOTES_FILE, filtered, 500);
    res.json({ ok: true });
  });

  app.post("/api/quotes", async (req, res) => {
    const validated = validateQuotePayload(req.body);
    if (!validated.ok) {
      res.status(400).json({ ok: false, error: validated.error });
      return;
    }

    const id = buildQuoteReferenceId();
    const record: QuoteRecord = {
      ...validated.payload,
      id,
      emailDispatched: false,
      createdAt: new Date().toISOString(),
    };

    const skipEmail =
      Boolean((req.body as { skipEmail?: unknown } | undefined)?.skipEmail) &&
      isBossRequestAuthenticated(req);
    if (!skipEmail) {
      try {
        record.emailDispatched = await dispatchToEmail(record);
      } catch (err) {
        console.error("Form-to-email dispatch failed:", err);
      }
    }

    const storedRecord: StoredQuoteRecord = {
      ...record,
      photos: record.photos.map((p) => ({ name: p.name, dataUrl: "" })),
      status: "new",
    };

    try {
      // Persist quote without bulky base64 photo strings so quotes.json stays fast
      writeQuote(storedRecord);
    } catch (err) {
      console.error("Failed to save quote:", err);
      res.status(500).json({
        ok: false,
        error: `Unable to save your request right now. Please call us or email ${RECIPIENT_EMAIL} directly.`,
      });
      return;
    }

    const responseMsg =
      record.urgency === "emergency"
        ? `Urgent request ${id} logged for ${record.name}. For an active leak right now, please also call (506) 271-4162 — Paul answers 24/7.`
        : record.emailDispatched
          ? `Quote request ${id} sent to ${RECIPIENT_EMAIL} for ${record.name}. Paul will follow up during business hours (Mon–Fri 6 a.m.–7 p.m.).`
          : `Quote request ${id} saved for ${record.name}. You can also tap "Email copy to Paul" below or call us anytime.`;

    res.status(201).json({
      ok: true,
      referenceId: id,
      emailDispatched: record.emailDispatched,
      photosDelivered: record.emailDispatched && record.photos.length > 0,
      recipient: RECIPIENT_EMAIL,
      message: responseMsg,
      quote: { ...storedRecord, photosCount: record.photos.length, photos: undefined },
    });
  });

  app.get("/api/newsletter", requireBossAuth, (_req, res) => {
    res.json({ ok: true, subscribers: readSubscribers() });
  });

  app.delete("/api/newsletter/:id", requireBossAuth, (req, res) => {
    const { id } = req.params;
    const existing = readSubscribers();
    const filtered = existing.filter((s) => s.id !== id);
    if (filtered.length === existing.length) {
      res.status(404).json({ ok: false, error: "Subscriber not found." });
      return;
    }
    writeJsonArray(NEWSLETTER_FILE, filtered, 2000);
    res.json({ ok: true });
  });

  app.post("/api/newsletter", (req, res) => {
    const body = req.body ?? {};
    const email = cleanField(body.email, 160).toLowerCase();
    const source = cleanField(body.source, 60) || "home-page";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({
        ok: false,
        error: "Please enter a valid email address to subscribe for seasonal roofing tips.",
      });
      return;
    }

    const entry: NewsletterSubscriber = {
      id: `NL-${Date.now().toString(36).toUpperCase().slice(-6)}`,
      email,
      source,
      createdAt: new Date().toISOString(),
    };

    try {
      const { duplicate } = saveSubscriber(entry);
      res.status(duplicate ? 200 : 201).json({
        ok: true,
        alreadySubscribed: duplicate,
        message: duplicate
          ? "You're already on the list for Paul's seasonal roofing tips."
          : "You're subscribed — watch your inbox for Paul's seasonal New Brunswick roofing tips.",
      });
    } catch (err) {
      console.error("Failed to save newsletter subscription:", err);
      res.status(500).json({
        ok: false,
        error: "Unable to save your subscription right now. Please try again shortly.",
      });
    }
  });

  app.get("/api/facebook/scheduled", requireBossAuth, (_req, res) => {
    res.json({ ok: true, posts: readScheduledPosts() });
  });

  app.post("/api/facebook/scheduled", requireBossAuth, async (req, res) => {
    const { message, imageUrl, scheduledFor, pageAccessToken, pageId } = req.body ?? {};
    if (typeof message !== "string" || !message.trim()) {
      res.status(400).json({ ok: false, error: "Post message is required." });
      return;
    }
    if (typeof scheduledFor !== "string" || !scheduledFor.trim()) {
      res.status(400).json({ ok: false, error: "A valid schedule date and time are required." });
      return;
    }

    const token = cleanField(pageAccessToken, 512) || getEnvFbToken();
    const pid = cleanField(pageId, 128) || process.env.FB_PAGE_ID?.trim();
    const newPost: ScheduledFacebookPost = {
      id: `SCH-${Date.now().toString(36).toUpperCase().slice(-6)}`,
      message: message.trim().slice(0, 4000),
      imageUrl: sanitizeImageInput(imageUrl),
      scheduledFor: scheduledFor.trim(),
      createdAt: new Date().toISOString(),
      status: "scheduled",
    };

    let nativelyScheduled = false;
    if (token && pid) {
      try {
        const metaRes = await publishToMetaGraph({
          message: newPost.message,
          imageUrl: newPost.imageUrl,
          pageId: pid,
          pageAccessToken: token,
          scheduledFor: newPost.scheduledFor,
        });
        if (metaRes.nativelyScheduled) {
          newPost.metaPostId = metaRes.postId;
          nativelyScheduled = true;
        }
      } catch (err) {
        res.status(500).json({
          ok: false,
          error: err instanceof Error ? err.message : "Failed to schedule with Meta Graph API.",
        });
        return;
      }
    }

    const existing = readScheduledPosts();
    existing.unshift(newPost);
    writeScheduledPosts(existing);

    res.status(201).json({
      ok: true,
      post: newPost,
      nativelyScheduled,
      message: nativelyScheduled
        ? `Scheduled directly on Meta for ${newPost.scheduledFor.replace("T", " at ")}!`
        : `Post saved to Boss's Quarters queue for ${newPost.scheduledFor.replace("T", " at ")}.`,
    });
  });

  app.post("/api/facebook/scheduled/:id/publish", requireBossAuth, async (req, res) => {
    const { id } = req.params;
    const { pageAccessToken, pageId } = req.body ?? {};
    const posts = readScheduledPosts();
    const post = posts.find((p) => p.id === id);
    if (!post) {
      res.status(404).json({ ok: false, error: "Scheduled post not found." });
      return;
    }

    const token = cleanField(pageAccessToken, 512) || getEnvFbToken();
    const pid = cleanField(pageId, 128) || process.env.FB_PAGE_ID?.trim();
    if (!token || !pid) {
      res.status(400).json({
        ok: false,
        error: "Add your Meta Page ID and Page Access Token first to publish live to Facebook.",
      });
      return;
    }

    try {
      const result = await publishToMetaGraph({
        message: post.message,
        imageUrl: post.imageUrl,
        pageId: pid,
        pageAccessToken: token,
      });
      post.status = "published";
      post.metaPostId = result.postId;
      post.publishedAt = new Date().toISOString();
      post.error = undefined;
      writeScheduledPosts(posts);
      res.json({ ok: true, post, message: "Published live to your Facebook Page!" });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "Failed to publish post.",
      });
    }
  });

  app.delete("/api/facebook/scheduled/:id", requireBossAuth, (req, res) => {
    const { id } = req.params;
    const existing = readScheduledPosts();
    const filtered = existing.filter((p) => p.id !== id);
    if (filtered.length === existing.length) {
      res.status(404).json({ ok: false, error: "Scheduled post not found." });
      return;
    }
    writeScheduledPosts(filtered);
    res.json({ ok: true });
  });

  app.post("/api/facebook/verify", requireBossAuth, async (req, res) => {
    const { pageAccessToken, pageId } = req.body ?? {};
    const token = cleanField(pageAccessToken, 512) || getEnvFbToken();
    const pid = cleanField(pageId, 128) || process.env.FB_PAGE_ID?.trim();

    if (!token || !pid) {
      res.status(400).json({
        ok: false,
        error: "Enter both a Meta Page ID and Page Access Token to verify.",
      });
      return;
    }

    try {
      const url = `https://graph.facebook.com/v19.0/${encodeURIComponent(
        pid
      )}?fields=id,name,link&access_token=${encodeURIComponent(token)}`;
      const fbRes = await fetch(url);
      const fbData = (await fbRes.json().catch(() => ({}))) as {
        id?: string;
        name?: string;
        link?: string;
        error?: { message?: string };
      };
      if (!fbRes.ok || !fbData.id) {
        res.status(400).json({
          ok: false,
          error: fbData.error?.message || `Facebook API error ${fbRes.status}`,
        });
        return;
      }
      res.json({
        ok: true,
        pageId: fbData.id,
        name: fbData.name || "Facebook Page",
        link: fbData.link || "",
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "Unable to reach Meta Graph API.",
      });
    }
  });

  app.post("/api/facebook/post", requireBossAuth, async (req, res) => {
    const { message, imageUrl, pageAccessToken, pageId } = req.body ?? {};
    if (typeof message !== "string" || !message.trim()) {
      res.status(400).json({ ok: false, error: "Post message is required." });
      return;
    }
    const token = cleanField(pageAccessToken, 512) || getEnvFbToken();
    const pid = cleanField(pageId, 128) || process.env.FB_PAGE_ID?.trim();

    if (!token || !pid) {
      res.json({
        ok: true,
        simulated: true,
        message:
          "Post preview verified! Add your Meta Page ID and Page Access Token below (or copy the text) to push directly to Facebook.",
      });
      return;
    }

    try {
      const trimmedMessage = message.trim().slice(0, 4000);
      const cleanImage = sanitizeImageInput(imageUrl);
      const result = await publishToMetaGraph({
        message: trimmedMessage,
        imageUrl: cleanImage,
        pageId: pid,
        pageAccessToken: token,
      });
      const nowIso = new Date().toISOString();
      const publishedEntry: ScheduledFacebookPost = {
        id: `PUB-${Date.now().toString(36).toUpperCase().slice(-6)}`,
        message: trimmedMessage,
        imageUrl: cleanImage,
        scheduledFor: nowIso.slice(0, 16),
        createdAt: nowIso,
        publishedAt: nowIso,
        status: "published",
        metaPostId: result.postId,
      };
      const existing = readScheduledPosts();
      existing.unshift(publishedEntry);
      writeScheduledPosts(existing);

      res.json({
        ok: true,
        postId: result.postId,
        post: publishedEntry,
        message: "Published live to your Facebook Page successfully!",
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "Failed to publish to Facebook.",
      });
    }
  });

  app.post("/api/ai/social-post", requireBossAuth, async (req, res) => {
    const { topic, customPrompt } = req.body ?? {};
    const customText = typeof customPrompt === "string" ? customPrompt.trim().slice(0, 400) : "";
    const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      const fallbacks: Record<string, string> = {
        metal:
          "Looking to upgrade your New Brunswick home with a lifetime metal roof? 🏠✨ Paul's Roofing brings 30 years of expert craftsmanship, 40-yr paint warranties, and 7 gorgeous colours to Quispamsis, Saint John, and surrounding areas. Get a free quote today! 📞 (506) 271-4162 #PaulsRoofing #MetalRoofing #NewBrunswick #Quispamsis",
        emergency:
          "New Brunswick winter storms can bring unexpected roof leaks and ice dams. ❄️💧 Paul's Roofing answers 24/7 for emergency repairs across Southern NB. Don't wait for water damage — call Paul anytime at (506) 271-4162! #EmergencyRoofRepair #SaintJohn #RoofLeak #PaulsRoofing",
        shingles:
          "Upgrading your roof with top-quality architectural shingles from IKO & BP? 🏡 Superior weather resistance, gorgeous designer colours, and maximum value. Contact Paul's Roofing for your free estimate! #ArchitecturalShingles #RoofReplacement #QuispamsisNB",
        inspection:
          "Is your roof ready for Atlantic Canada weather? 🍂 Free roof inspections across Quispamsis, Rothesay, Saint John & Hampton. We check shingles, flashing, vents, and gutters before small issues become big leaks. Book your free quote! #RoofInspection #PaulsRoofing",
      };
      const fallbackText = customText
        ? `${customText} — Straight work, done right across Quispamsis, Saint John & Southern New Brunswick. 🏠🔨 Call Paul's Roofing for a free estimate at (506) 271-4162! #PaulsRoofing #Quispamsis #NewBrunswick`
        : fallbacks[topic] || fallbacks.metal;
      res.json({ ok: true, postText: fallbackText });
      return;
    }

    try {
      const { GoogleGenAI } = await import("@google/genai");
      const ai = new GoogleGenAI({ apiKey });
      const subjectLine = customText || topic || "metal roofing and free quotes";
      const prompt = `Write a professional, engaging Facebook post for "Paul's Roofing" (a trusted roofing contractor in Quispamsis and Southern New Brunswick, owned by Paul Carey, with 30 years experience). Topic / Job note: ${subjectLine}. Include emojis, relevant hashtags (#PaulsRoofing #Quispamsis #RoofingContractor), and a call to action with phone (506) 271-4162. Keep it under 200 words.`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });
      res.json({
        ok: true,
        postText: response.text || "Professional roofing update from Paul's Roofing!",
      });
    } catch {
      res.json({
        ok: true,
        postText:
          "Protect your home with expert roofing in Quispamsis and Southern New Brunswick! 30 years experience, free quotes & 24/7 emergency leak repair. Call Paul: (506) 271-4162 #PaulsRoofing #Quispamsis",
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*all", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Paul's Roofing server running on http://localhost:${PORT}`);
    setInterval(() => {
      processDueScheduledPosts().catch(() => {});
    }, 60_000);
  });
}

startServer();
