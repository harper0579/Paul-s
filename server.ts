import dotenv from "dotenv";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { ARTICLES } from "./src/data/articles";
import { SERVICE_AREAS } from "./src/data/siteContent";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: [path.join(__dirname, ".env.development.local"), path.join(__dirname, ".env")], quiet: true });

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(__dirname, "data");
const QUOTES_FILE = path.join(DATA_DIR, "quotes.json");
const NEWSLETTER_FILE = path.join(DATA_DIR, "newsletter.json");
const RECIPIENT_EMAIL =
  process.env.QUOTE_RECIPIENT_EMAIL_2?.trim() ||
  process.env.QUOTE_RECIPIENT_EMAIL?.trim() ||
  "paulcarey802@gmail.com";

interface QuoteRecord {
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
}

function readQuotes(): QuoteRecord[] {
  try {
    if (!fs.existsSync(QUOTES_FILE)) return [];
    const raw = fs.readFileSync(QUOTES_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeQuote(record: QuoteRecord): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const existing = readQuotes();
  existing.unshift(record);
  fs.writeFileSync(QUOTES_FILE, JSON.stringify(existing.slice(0, 500), null, 2), "utf8");
}

interface NewsletterSubscriber {
  id: string;
  email: string;
  source: string;
  createdAt: string;
}

function readSubscribers(): NewsletterSubscriber[] {
  try {
    if (!fs.existsSync(NEWSLETTER_FILE)) return [];
    const raw = fs.readFileSync(NEWSLETTER_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSubscriber(entry: NewsletterSubscriber): { duplicate: boolean } {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const existing = readSubscribers();
  const normalized = entry.email.toLowerCase();
  if (existing.some((item) => item.email.toLowerCase() === normalized)) {
    return { duplicate: true };
  }
  existing.unshift(entry);
  fs.writeFileSync(NEWSLETTER_FILE, JSON.stringify(existing.slice(0, 2000), null, 2), "utf8");
  return { duplicate: false };
}

function cleanField(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

async function dispatchToEmail(record: QuoteRecord): Promise<boolean> {
  const prefix = record.urgency === "emergency" ? "[URGENT 24/7 EMERGENCY]" : "[Quote Request]";
  const subject = `${prefix} ${record.projectType} (${record.roofType}) — ${record.name}${
    record.town ? ` in ${record.town}` : ""
  } [${record.id}]`;

  const textBody = [
    `Reference: ${record.id}`,
    `Urgency: ${record.urgency === "emergency" ? "24/7 Emergency Leak / Urgent" : "Standard Quote / Inspection"}`,
    `Name: ${record.name}`,
    `Phone: ${record.phone}`,
    `Email: ${record.email || "Not provided"}`,
    `Town: ${record.town || "Not provided"}`,
    `Project Type: ${record.projectType}`,
    `Roof Type: ${record.roofType}`,
    "",
    "Job Details:",
    record.description || "No additional details provided.",
    "",
    `Submitted: ${record.createdAt}`,
  ].join("\n");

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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "32kb" }));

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

    for (const area of SERVICE_AREAS) {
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

  app.post("/api/quotes", async (req, res) => {
    const body = req.body ?? {};
    const urgency = body.urgency === "emergency" ? "emergency" : "standard";
    const projectType = cleanField(body.projectType, 60);
    const roofType = cleanField(body.roofType, 40);
    const description = cleanField(body.description, 2000);
    const name = cleanField(body.name, 120);
    const phone = cleanField(body.phone, 40);
    const email = cleanField(body.email, 160);
    const town = cleanField(body.town, 80);

    const missing: string[] = [];
    if (!projectType) missing.push("a project type");
    if (!roofType) missing.push("a roof type");
    if (!name) missing.push("your name");
    if (!phone) missing.push("your phone number");

    if (missing.length > 0) {
      res.status(400).json({
        ok: false,
        error: `Please add ${missing.join(", ")} so Paul can quote the job and call you back.`,
      });
      return;
    }

    const digits = phone.replace(/\D/g, "");
    if (digits.length < 7) {
      res.status(400).json({
        ok: false,
        error: "Please enter a valid 7- to 10-digit phone number so we can reach you.",
      });
      return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({
        ok: false,
        error: "Please enter a valid email address or leave the email field blank.",
      });
      return;
    }

    const id = `PR-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    const record: QuoteRecord = {
      id,
      urgency,
      projectType,
      roofType,
      description,
      name,
      phone,
      email,
      town,
      emailDispatched: false,
      createdAt: new Date().toISOString(),
    };

    try {
      record.emailDispatched = await dispatchToEmail(record);
    } catch (err) {
      console.error("Form-to-email dispatch failed:", err);
      // Still persist the quote locally so no homeowner lead is lost
    }

    try {
      writeQuote(record);
    } catch (err) {
      console.error("Failed to save quote:", err);
      res.status(500).json({
        ok: false,
        error: `Unable to save your request right now. Please call us or email ${RECIPIENT_EMAIL} directly.`,
      });
      return;
    }

    const responseMsg =
      urgency === "emergency"
        ? `Urgent request ${id} logged for ${name}. For an active leak right now, please also call us — Paul answers 24/7.`
        : record.emailDispatched
        ? `Quote request ${id} sent to ${RECIPIENT_EMAIL} for ${name}. Paul will follow up during business hours (Mon–Fri 6 a.m.–7 p.m.).`
        : `Quote request ${id} saved for ${name}. You can also tap "Email copy to Paul" below or call us anytime.`;

    res.status(201).json({
      ok: true,
      referenceId: id,
      emailDispatched: record.emailDispatched,
      recipient: RECIPIENT_EMAIL,
      message: responseMsg,
    });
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

  app.post("/api/facebook/post", async (req, res) => {
    const { message, imageUrl, pageAccessToken, pageId } = req.body ?? {};
    if (!message) {
      res.status(400).json({ ok: false, error: "Post message is required." });
      return;
    }
    const token = pageAccessToken || process.env.FB_PAGE_ACCESS_TOKEN;
    const pid = pageId || process.env.FB_PAGE_ID;

    if (!token || !pid) {
      res.json({
        ok: true,
        simulated: true,
        message: "Post prepared successfully! (To publish live to Facebook automatically, provide Page Access Token and Page ID).",
      });
      return;
    }

    try {
      const endpoint = imageUrl
        ? `https://graph.facebook.com/v19.0/${pid}/photos`
        : `https://graph.facebook.com/v19.0/${pid}/feed`;

      const bodyData = imageUrl
        ? { url: imageUrl, caption: message, access_token: token }
        : { message, access_token: token };

      const fbRes = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyData),
      });
      const fbData = await fbRes.json();
      if (!fbRes.ok) {
        throw new Error(fbData?.error?.message || `Facebook API error ${fbRes.status}`);
      }
      res.json({ ok: true, postId: fbData.id || fbData.post_id, message: "Published live to your Facebook Page successfully!" });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "Failed to publish to Facebook.",
      });
    }
  });

  app.post("/api/ai/social-post", async (req, res) => {
    const { topic } = req.body ?? {};
    const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      const fallbacks: Record<string, string> = {
        metal: "Looking to upgrade your New Brunswick home with a lifetime metal roof? 🏠✨ Paul's Roofing brings 30 years of expert craftsmanship, 40-yr paint warranties, and 7 gorgeous colours to Quispamsis, Saint John, and surrounding areas. Get a free quote today! 📞 (506) 271-4162 #PaulsRoofing #MetalRoofing #NewBrunswick #Quispamsis",
        emergency: "New Brunswick winter storms can bring unexpected roof leaks and ice dams. ❄️💧 Paul's Roofing answers 24/7 for emergency repairs across Southern NB. Don't wait for water damage — call Paul anytime at (506) 271-4162! #EmergencyRoofRepair #SaintJohn #RoofLeak #PaulsRoofing",
        shingles: "Upgrading your roof with top-quality architectural shingles from IKO & BP? 🏡 Superior weather resistance, gorgeous designer colours, and maximum value. Contact Paul's Roofing for your free estimate! #ArchitecturalShingles #RoofReplacement #QuispamsisNB",
        inspection: "Is your roof ready for Atlantic Canada weather? 🍂 Free roof inspections across Quispamsis, Rothesay, Saint John & Hampton. We check shingles, flashing, vents, and gutters before small issues become big leaks. Book your free quote! #RoofInspection #PaulsRoofing",
      };
      res.json({ ok: true, postText: fallbacks[topic] || fallbacks.metal });
      return;
    }

    try {
      const { GoogleGenAI } = await import("@google/genai");
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `Write a professional, engaging Facebook post for "Paul's Roofing" (a trusted roofing contractor in Quispamsis and Southern New Brunswick, owned by Paul Carey, with 30 years experience). Topic: ${topic || "metal roofing and free quotes"}. Include emojis, relevant hashtags (#PaulsRoofing #Quispamsis #RoofingContractor), and a call to action with phone (506) 271-4162. Keep it under 200 words.`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });
      res.json({ ok: true, postText: response.text || "Professional roofing update from Paul's Roofing!" });
    } catch {
      res.json({
        ok: true,
        postText: "Protect your home with expert roofing in Quispamsis and Southern New Brunswick! 30 years experience, free quotes & 24/7 emergency leak repair. Call Paul: (506) 271-4162 #PaulsRoofing #Quispamsis",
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
  });
}

startServer();
