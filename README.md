# Paul's Roofing fix — footer + Resend quote endpoint (Dec 4, 2026)

Built from repo HEAD `17591795` (Nov 27, 2026). Nothing pushed:
GitHub App write is still read-only — branch creation failed Dec 4 with
`403 Resource not accessible by integration`, same as Nov 25.

## What this patch does

### Footer (`src/components/Footer.tsx`)
1. **"Call Call Us" fixed.** The footer rendered `Call {CONTACT.phoneDisplay}`
   and `phoneDisplay` is already `"Call Us"`, so visitors saw "Call Call Us".
   Now renders just `{CONTACT.phoneDisplay}` → "Call Us".
2. **Business hours rebuilt for all sizes.** The single `{CONTACT.hours}`
   paragraph wrapped mid-phrase in the narrow column. Now two short blocks:
   "Quotes & installs / Mon–Fri 6 a.m. – 7 p.m." and "Emergency leaks /
   Call anytime, 24/7". Same facts as `CONTACT.hours` (left untouched).

### Quote form → Resend (`api/quotes.ts` new, `src/lib/quoteEmail.ts` new)
- New Vercel serverless `api/quotes.ts` (same shape as `api/newsletter.ts`).
  Dispatch order: Resend → server-side Web3Forms → the browser fallback
  already in the form. Destination defaults to `paulcarey802@gmail.com`
  (Paul's Gmail — `paul@paulroofs.com` still receives nothing), overridable
  with `QUOTE_RECIPIENT_EMAIL`. That env var is also the recipient for the
  existing `api/newsletter.ts`, so setting it once covers both.
- Response shape matches what the current form expects:
  `{ ok, referenceId, emailDispatched, photosDelivered, recipient, message }`.

### Quote form client (`src/components/QuoteSection.tsx`, surgical fix only)
- **The actual bug:** the form did `await res.json()` on the `/api/quotes`
  404 HTML page, which throws — so the Web3Forms fallback never ran and
  nothing was ever sent. Now the parse is defensive: a dead endpoint falls
  through to the browser Web3Forms attempt with a client-generated
  reference id, and the confirmation says so honestly when nothing
  dispatched anywhere.
- Also fixed the same "Call Call Us" / "email Email Us" doubling in the
  form's own error/success strings ("Please call Paul or send him an
  email instead", "please also call Paul — he answers 24/7").
- No new fields, no photo upload, no other changes — Craig's Nov 27 form
  (Gmail send, Places autocomplete) is kept exactly as-is. The fuller
  patch with new fields + photos is still parked in
  `~/workspace/quote-form-branch/` if wanted later.

### Header (`src/components/Header.tsx`, `public/images/logo-clean.png` new)
- **Logo swapped altogether (Craig Dec 4).** The old `logo-badge.png` is a
  wide metal plate whose transparency was never clean (magenta placeholder
  showing at the edges) — at header size it read as a dark rectangle
  fighting the navy block behind it. New header carries the clean
  roofs-mark + "PAUL'S / ROOFING" lockup on true transparency, no plate,
  no tagline — the same stacked two-line direction Craig approved for
  small sizes.
- `logo-clean.png` was rebuilt from
  `pauls_high_quality_logo_with_no_background.png`, which turned out to
  have a checkerboard baked into it (RGB, no alpha). Cleaned with a
  brightness ramp, stray magenta pixels removed (3), trimmed, resized to
  512 px. Verified: RGBA, transparent corners, 0 magenta pixels.
- Header code: navy half-background pseudo-element removed, navy block
  behind the logo link removed — plain white header, logo at `h-12 sm:h-14`.
  Nav links, Get a Quote button, mobile menu untouched. Footer still uses
  `logo-badge.png` (looks right there), favicon untouched.
- Header and Footer are shared components, so these changes land on
  every page, not just the homepage.

## How to land it

### Option A — AI Studio (works today)
Copy these 5 files over the repo files at the same relative paths,
commit on a branch, push, merge. Vercel auto-deploys from `main`.
- `api/quotes.ts`
- `src/lib/quoteEmail.ts`
- `src/components/QuoteSection.tsx`
- `src/components/Footer.tsx`
- `src/components/Header.tsx`
- `public/images/logo-clean.png` (new file)

### Option B — let Muse push it
GitHub → Settings → Applications → Meta Muse AI → Configure → make sure
`harper0579/Paul-s` is selected AND Permissions → Contents is
"Read and write". Then tell Muse to retry the push.

## Still needs a human (one time, then nobody is in the loop)

1. **Resend account (Paul, 2 min, free).** Sign up at resend.com with
   **paulcarey802@gmail.com** as the account email. That matters: the free
   test sender `onboarding@resend.dev` only delivers to the Resend
   account owner's own email, so the account must be Paul's for the mail
   to reach him. Copy the API key.
2. **Vercel env vars** (Production) on the `placedsheds`/`paulroof`
   project — set once, then every quote lands in Paul's inbox with no
   Craig involvement:
   - `RESEND_API_KEY` = the key from step 1
   - `RESEND_FROM_EMAIL` = `Paul's Roofing Website <onboarding@resend.dev>`
   - `QUOTE_RECIPIENT_EMAIL` = `paulcarey802@gmail.com`
3. **Live test.** Submit a quote on paulroof.vercel.app and confirm the
   branded email lands at paulcarey802@gmail.com. Also worth one test
   with the Resend key removed, to prove the Web3Forms fallback path
   works on its own.

## Not verified

No local build/typecheck was run (repo checkout failed a security
execution-risk check Nov 25). The Vercel preview deployment is the
verification step. The diffs against HEAD were verified by hand: only
the intended lines changed in `Footer.tsx` and `QuoteSection.tsx`.
