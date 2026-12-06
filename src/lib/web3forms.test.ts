import test from "node:test";
import assert from "node:assert/strict";
import {
  buildNewsletterWeb3FormsFields,
  buildQuoteWeb3FormsFields,
  DEFAULT_WEB3FORMS_ACCESS_KEY,
  fieldsToFormData,
  getWeb3FormsAccessKey,
} from "./web3forms";

test("getWeb3FormsAccessKey prefers explicit env key and falls back to public key", () => {
  assert.equal(getWeb3FormsAccessKey("  custom-key  "), "custom-key");
  assert.equal(getWeb3FormsAccessKey(""), DEFAULT_WEB3FORMS_ACCESS_KEY);
  assert.equal(getWeb3FormsAccessKey(undefined), DEFAULT_WEB3FORMS_ACCESS_KEY);
});

test("buildQuoteWeb3FormsFields builds complete quote payload without blank email", () => {
  const fields = buildQuoteWeb3FormsFields(
    {
      referenceId: "PR-ABC123",
      urgency: "emergency",
      projectType: "Repair / Leak",
      roofType: "Metal",
      roofAge: "10–20 years",
      roofSize: "1,000–2,000 sq ft",
      bestTimeToCall: "Morning",
      description: "Active leak over kitchen",
      name: "Sam Cormier",
      phone: "(506) 555-0100",
      town: "Rothesay",
      photosCount: 2,
    },
    DEFAULT_WEB3FORMS_ACCESS_KEY
  );

  assert.equal(fields.access_key, DEFAULT_WEB3FORMS_ACCESS_KEY);
  assert.match(fields.subject, /^\[URGENT 24\/7 EMERGENCY\]/);
  assert.match(fields.subject, /\[PR-ABC123\]/);
  assert.equal(fields.name, "Sam Cormier");
  assert.equal("email" in fields, false);
  assert.match(fields.message, /2 photo\(s\)/);
  assert.match(fields.message, /Active leak over kitchen/);

  const fd = fieldsToFormData(fields);
  assert.equal(fd.get("access_key"), DEFAULT_WEB3FORMS_ACCESS_KEY);
  assert.equal(fd.get("reference_id"), "PR-ABC123");
});

test("buildQuoteWeb3FormsFields includes email and replyto when provided", () => {
  const fields = buildQuoteWeb3FormsFields(
    {
      referenceId: "PR-XYZ999",
      urgency: "standard",
      projectType: "Replacement",
      roofType: "Shingles",
      name: "Pat Kelly",
      phone: "506-555-0122",
      email: "  pat@example.com ",
    },
    DEFAULT_WEB3FORMS_ACCESS_KEY
  );
  assert.equal(fields.email, "pat@example.com");
  assert.equal(fields.replyto, "pat@example.com");
});

test("buildNewsletterWeb3FormsFields formats newsletter fields", () => {
  const fields = buildNewsletterWeb3FormsFields(
    "reader@example.com",
    "footer",
    DEFAULT_WEB3FORMS_ACCESS_KEY,
    "2026-12-06T00:00:00.000Z"
  );
  assert.equal(fields.email, "reader@example.com");
  assert.equal(fields.source, "footer");
  assert.match(fields.subject, /reader@example\.com/);
  assert.match(fields.message, /2026-12-06T00:00:00\.000Z/);
});
