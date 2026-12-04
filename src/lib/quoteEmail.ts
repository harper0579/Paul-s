// Shared quote-form helpers used by both the local Express server (server.ts)
// and the Vercel serverless function (api/quotes.ts), so the email Paul
// receives and the validation rules are identical in both places.
// Pure functions only — no Node or browser APIs — so it can be imported anywhere.

export interface QuotePhoto {
  name: string;
  /** data:image/jpeg;base64,... (client-downscaled before sending) */
  dataUrl: string;
}

export interface QuotePayload {
  urgency: "standard" | "emergency";
  projectType: string;
  roofType: string;
  roofAge: string;
  roofSize: string;
  bestTimeToCall: string;
  description: string;
  name: string;
  phone: string;
  email: string;
  town: string;
  photos: QuotePhoto[];
  botcheck: boolean;
}

export interface QuoteRecord extends QuotePayload {
  id: string;
  emailDispatched: boolean;
  createdAt: string;
}

export const ROOF_AGES = [
  "Under 5 years",
  "5–10 years",
  "10–20 years",
  "Over 20 years",
  "Not sure",
] as const;

export const ROOF_SIZES = [
  "Under 1,000 sq ft",
  "1,000–2,000 sq ft",
  "2,000–3,000 sq ft",
  "Over 3,000 sq ft",
  "Not sure",
] as const;

export const CALL_TIMES = ["Morning", "Afternoon", "Evening", "Anytime"] as const;

export const MAX_PHOTOS = 3;
/** ~300 KB per photo after client-side downscaling. */
export const MAX_PHOTO_DATA_URL_CHARS = 400_000;

export function cleanField(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function cleanOption(value: unknown, options: readonly string[]): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  return (options as readonly string[]).includes(trimmed) ? trimmed : "";
}

function cleanPhotos(value: unknown): QuotePhoto[] {
  if (!Array.isArray(value)) return [];
  const photos: QuotePhoto[] = [];
  for (const item of value.slice(0, MAX_PHOTOS)) {
    if (!item || typeof item !== "object") continue;
    const { name, dataUrl } = item as { name?: unknown; dataUrl?: unknown };
    if (typeof name !== "string" || typeof dataUrl !== "string") continue;
    if (!/^data:image\/(jpeg|png);base64,/.test(dataUrl)) continue;
    if (dataUrl.length > MAX_PHOTO_DATA_URL_CHARS) continue;
    photos.push({ name: name.slice(0, 120), dataUrl });
  }
  return photos;
}

export function buildQuoteReferenceId(): string {
  return `PR-${Date.now().toString(36).toUpperCase().slice(-6)}`;
}

export type QuoteValidation =
  | { ok: true; payload: QuotePayload }
  | { ok: false; error: string };

export function validateQuotePayload(body: unknown): QuoteValidation {
  const data = (body ?? {}) as Record<string, unknown>;

  // Honeypot: a filled botcheck means a bot filled a field humans never see.
  if (data.botcheck) {
    return {
      ok: false,
      error: "Unable to send your request right now. Please call (506) 271-4162.",
    };
  }

  const urgency = data.urgency === "emergency" ? "emergency" : "standard";
  const projectType = cleanField(data.projectType, 60);
  const roofType = cleanField(data.roofType, 40);
  const roofAge = cleanOption(data.roofAge, ROOF_AGES);
  const roofSize = cleanOption(data.roofSize, ROOF_SIZES);
  const bestTimeToCall = cleanOption(data.bestTimeToCall, CALL_TIMES);
  const description = cleanField(data.description, 2000);
  const name = cleanField(data.name, 120);
  const phone = cleanField(data.phone, 40);
  const email = cleanField(data.email, 160);
  const town = cleanField(data.town, 80);
  const photos = cleanPhotos(data.photos);

  const missing: string[] = [];
  if (!projectType) missing.push("a project type");
  if (!roofType) missing.push("a roof type");
  if (!name) missing.push("your name");
  if (!phone) missing.push("your phone number");

  if (missing.length > 0) {
    return {
      ok: false,
      error: `Please add ${missing.join(", ")} so Paul can quote the job and call you back.`,
    };
  }

  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) {
    return {
      ok: false,
      error: "Please enter a valid 7- to 10-digit phone number so we can reach you.",
    };
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      ok: false,
      error: "Please enter a valid email address or leave the email field blank.",
    };
  }

  return {
    ok: true,
    payload: {
      urgency,
      projectType,
      roofType,
      roofAge,
      roofSize,
      bestTimeToCall,
      description,
      name,
      phone,
      email,
      town,
      photos,
      botcheck: false,
    },
  };
}

export function buildQuoteSubject(
  record: Pick<QuotePayload, "urgency" | "projectType" | "roofType" | "name" | "town"> & {
    id: string;
  },
): string {
  const prefix = record.urgency === "emergency" ? "[URGENT 24/7 EMERGENCY]" : "[Quote Request]";
  return `${prefix} ${record.projectType} (${record.roofType}) — ${record.name}${
    record.town ? ` in ${record.town}` : ""
  } [${record.id}]`;
}

function urgencyLabel(urgency: "standard" | "emergency"): string {
  return urgency === "emergency"
    ? "24/7 Emergency Leak — Urgent"
    : "Standard Quote / Inspection";
}

function orNotProvided(value: string): string {
  return value || "Not provided";
}

export function buildQuoteTextBody(record: QuoteRecord): string {
  return [
    `Reference: ${record.id}`,
    `Urgency: ${urgencyLabel(record.urgency)}`,
    `Name: ${record.name}`,
    `Phone: ${record.phone}`,
    `Email: ${orNotProvided(record.email)}`,
    `Town: ${orNotProvided(record.town)}`,
    `Project Type: ${record.projectType}`,
    `Roof Type: ${record.roofType}`,
    `Roof Age: ${orNotProvided(record.roofAge)}`,
    `Approx. Roof Size: ${orNotProvided(record.roofSize)}`,
    `Best Time to Call: ${orNotProvided(record.bestTimeToCall)}`,
    `Photos Attached: ${
      record.photos.length > 0 ? `${record.photos.length} photo(s)` : "None"
    }`,
    "",
    "Job Details:",
    record.description || "No additional details provided.",
    "",
    `Submitted: ${record.createdAt}`,
  ].join("\n");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildQuoteHtmlBody(record: QuoteRecord): string {
  const rows: Array<[string, string]> = [
    ["Reference", record.id],
    ["Urgency", urgencyLabel(record.urgency)],
    ["Name", record.name],
    ["Phone", record.phone],
    ["Email", orNotProvided(record.email)],
    ["Town", orNotProvided(record.town)],
    ["Project Type", record.projectType],
    ["Roof Type", record.roofType],
    ["Roof Age", orNotProvided(record.roofAge)],
    ["Approx. Roof Size", orNotProvided(record.roofSize)],
    ["Best Time to Call", orNotProvided(record.bestTimeToCall)],
    [
      "Photos Attached",
      record.photos.length > 0 ? `${record.photos.length} photo(s)` : "None",
    ],
  ];
  const rowsHtml = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px 12px;border-bottom:1px solid #dbe6ef;font-weight:700;color:#081A33;white-space:nowrap;">${escapeHtml(label)}</td><td style="padding:8px 12px;border-bottom:1px solid #dbe6ef;color:#1f334d;">${escapeHtml(value)}</td></tr>`,
    )
    .join("");
  const details = escapeHtml(
    record.description || "No additional details provided.",
  ).replace(/\n/g, "<br>");
  const urgent = record.urgency === "emergency";
  return `<!doctype html><html><body style="margin:0;font-family:Arial,Helvetica,sans-serif;background:#eef4f9;color:#081A33;">
<div style="max-width:600px;margin:0 auto;padding:24px 16px;">
<div style="background:#ffffff;border:1px solid #C3D6EA;border-bottom:none;border-top-left-radius:12px;border-top-right-radius:12px;text-align:center;padding:16px;"><img src="https://paulroof.vercel.app/images/logo-clean.png" alt="Paul's Roofing" style="height:72px;width:auto;"></div>
<div style="background:#081A33;color:#fff;border-left:1px solid #C3D6EA;border-right:1px solid #C3D6EA;padding:20px 24px;">
<h1 style="margin:0;font-size:20px;">Paul's Roofing — ${urgent ? "24/7 Emergency Request" : "New Quote Request"}</h1>
<p style="margin:6px 0 0;font-size:14px;color:#bae6fd;">Reference ${escapeHtml(record.id)} &middot; ${urgent ? "Call the homeowner now — active leak" : "Free quote request"}</p>
</div>
<div style="background:#fff;border:1px solid #C3D6EA;border-top:0;border-radius:0 0 12px 12px;padding:8px 12px 20px;">
<table style="width:100%;border-collapse:collapse;font-size:14px;">${rowsHtml}</table>
<h2 style="font-size:15px;margin:20px 12px 6px;">Job details</h2>
<p style="margin:0 12px;font-size:14px;line-height:1.6;color:#1f334d;">${details}</p>
<p style="margin:20px 12px 0;"><a href="tel:+15062714162" style="display:inline-block;background:#0B6CB8;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px;">Call ${escapeHtml(record.name)} — ${escapeHtml(record.phone)}</a></p>
<p style="margin:16px 12px 0;font-size:12px;color:#47617F;">Submitted ${escapeHtml(record.createdAt)} via paulroof.vercel.app &middot; Quotes and installs Mon–Fri 6:00 a.m.–7:00 p.m. &middot; Emergency leaks 24/7</p>
</div></div></body></html>`;
}

export interface ResendAttachment {
  filename: string;
  content: string;
}

export function buildResendAttachments(photos: QuotePhoto[]): ResendAttachment[] {
  return photos.map((photo) => ({
    filename: photo.name,
    content: photo.dataUrl.replace(/^data:image\/(jpeg|png);base64,/, ""),
  }));
}
