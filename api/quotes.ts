import {
  buildQuoteHtmlBody,
  buildQuoteReferenceId,
  buildQuoteSubject,
  buildQuoteTextBody,
  buildResendAttachments,
  validateQuotePayload,
} from "../src/lib/quoteEmail";
import type { QuoteRecord } from "../src/lib/quoteEmail";

interface QuotesRequest {
  method?: string;
  body?: unknown;
}

interface QuotesResponse {
  status: (code: number) => QuotesResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

// Vercel serverless replacement for the Express POST /api/quotes route.
// The Express server (server.ts) does not run on Vercel's static deployment,
// so without this function the quote form's first request 404s on
// paulroof.vercel.app and the browser-side Web3Forms fallback never runs.
export default async function handler(req: QuotesRequest, res: QuotesResponse) {
  res.setHeader("Allow", "POST, OPTIONS");

  if (req.method === "OPTIONS") {
    res.status(200).json({ ok: true });
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "Method not allowed." });
    return;
  }

  let parsedBody: unknown = {};
  if (typeof req.body === "string") {
    try {
      parsedBody = JSON.parse(req.body);
    } catch {
      parsedBody = {};
    }
  } else if (req.body && typeof req.body === "object") {
    parsedBody = req.body;
  }

  const validated = validateQuotePayload(parsedBody);
  if (!validated.ok) {
    res.status(400).json({ ok: false, error: validated.error });
    return;
  }

  const recipient =
    process.env.QUOTE_RECIPIENT_EMAIL_2?.trim() ||
    process.env.QUOTE_RECIPIENT_EMAIL?.trim() ||
    "paulcarey802@gmail.com";
  const record: QuoteRecord = {
    ...validated.payload,
    id: buildQuoteReferenceId(),
    emailDispatched: false,
    createdAt: new Date().toISOString(),
  };

  let emailDispatched = false;
  let photosDelivered = false;

  // Primary: Resend — branded HTML email, photo attachments included.
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      const resendRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM_EMAIL || "Paul's Roofing Website <onboarding@resend.dev>",
          to: [recipient],
          reply_to: record.email || undefined,
          subject: buildQuoteSubject(record),
          text: buildQuoteTextBody(record),
          html: buildQuoteHtmlBody(record),
          attachments: buildResendAttachments(record.photos),
        }),
      });
      if (resendRes.ok) {
        emailDispatched = true;
        photosDelivered = record.photos.length > 0;
      }
    } catch {
      // Fall through to the Web3Forms attempt below
    }
  }

  // Fallback: server-side Web3Forms (plain-text email, no attachments).
  // NOTE: Web3Forms documents server-to-server posting as a paid-plan feature,
  // so this is best-effort only — the browser-side fallback is the reliable path.
  if (!emailDispatched) {
    const web3formsKey = process.env.WEB3FORMS_ACCESS_KEY?.trim();
    if (web3formsKey) {
      try {
        const web3Res = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            access_key: web3formsKey,
            subject: buildQuoteSubject(record),
            from_name: record.name,
            email: record.email || recipient,
            replyto: record.email || undefined,
            to: recipient,
            message: buildQuoteTextBody(record),
          }),
        });
        const data = await web3Res.json().catch(() => ({}));
        if (web3Res.ok && data?.success) {
          emailDispatched = true;
        }
      } catch {
        // Leave emailDispatched false; the client tries browser Web3Forms next
      }
    }
  }

  // NOTE: no quotes.json persistence here — Vercel serverless functions have
  // no shared filesystem. The email dispatch above is the record of the lead.

  const message =
    record.urgency === "emergency"
      ? `Urgent request ${record.id} logged for ${record.name}. For an active leak right now, please also call (506) 271-4162 — Paul answers 24/7.`
      : emailDispatched
        ? `Quote request ${record.id} sent to ${recipient} for ${record.name}. Paul will follow up during business hours (Mon–Fri 6 a.m.–7 p.m.).`
        : `Quote request ${record.id} could not be emailed automatically. Please tap "Email copy to Paul" below or call (506) 271-4162 anytime.`;

  res.status(201).json({
    ok: true,
    referenceId: record.id,
    emailDispatched,
    photosDelivered,
    recipient,
    message,
  });
}
