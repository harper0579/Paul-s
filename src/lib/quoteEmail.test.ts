import test from "node:test";
import assert from "node:assert/strict";
import {
  buildQuoteHtmlBody,
  buildQuoteSubject,
  buildQuoteTextBody,
  validateQuotePayload,
  type QuoteRecord,
} from "./quoteEmail";

test("validateQuotePayload rejects missing required fields", () => {
  const res = validateQuotePayload({ urgency: "standard" });
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.match(res.error, /project type/i);
    assert.match(res.error, /roof type/i);
    assert.match(res.error, /name/i);
    assert.match(res.error, /phone number/i);
  }
});

test("validateQuotePayload rejects short phone numbers and bad emails", () => {
  const shortPhone = validateQuotePayload({
    projectType: "Replacement",
    roofType: "Metal",
    name: "Jane Doe",
    phone: "123",
  });
  assert.equal(shortPhone.ok, false);

  const badEmail = validateQuotePayload({
    projectType: "Replacement",
    roofType: "Metal",
    name: "Jane Doe",
    phone: "506-555-0199",
    email: "not-an-email",
  });
  assert.equal(badEmail.ok, false);
});

test("validateQuotePayload accepts valid quote with optional specs", () => {
  const res = validateQuotePayload({
    urgency: "emergency",
    projectType: "Repair / Leak",
    roofType: "Shingles",
    roofAge: "10–20 years",
    roofSize: "1,000–2,000 sq ft",
    bestTimeToCall: "Morning",
    description: "Leak near chimney flashing",
    name: "Bob LeBlanc",
    phone: "(506) 555-0144",
    email: "bob@example.com",
    town: "Quispamsis",
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.payload.urgency, "emergency");
    assert.equal(res.payload.roofAge, "10–20 years");
    assert.equal(res.payload.bestTimeToCall, "Morning");
  }
});

test("buildQuoteSubject and bodies include white logo band and emergency prefix", () => {
  const record: QuoteRecord = {
    id: "PR-TEST01",
    urgency: "emergency",
    projectType: "Repair / Leak",
    roofType: "Metal",
    roofAge: "Over 20 years",
    roofSize: "Not sure",
    bestTimeToCall: "Anytime",
    description: "Active drip in attic",
    name: "Alice MacDonald",
    phone: "506-555-0188",
    email: "alice@example.com",
    town: "Hampton",
    photos: [],
    botcheck: false,
    emailDispatched: false,
    createdAt: "2026-12-05T12:00:00.000Z",
  };

  const subject = buildQuoteSubject(record);
  assert.match(subject, /^\[URGENT 24\/7 EMERGENCY\]/);
  assert.match(subject, /Hampton/);
  assert.match(subject, /\[PR-TEST01\]/);

  const text = buildQuoteTextBody(record);
  assert.match(text, /Reference: PR-TEST01/);
  assert.match(text, /Active drip in attic/);

  const html = buildQuoteHtmlBody(record);
  assert.match(html, /https:\/\/paulroof\.vercel\.app\/images\/logo-clean\.png/);
  assert.match(html, /border-top-left-radius:12px/);
  assert.match(html, /Alice MacDonald/);
});
