---
doc: PLAN-remaining-work
status: active
created: "2026-11-29"
recorded_in_repo: "2026-12-01"
purpose: "Cross-repo remaining work audit and backlog (Blockers B1-B9, Email E1-E5, Should-do S1-S10, Nice-to-have N1-N8)"
---

# MLS: What Is Still Unfinished (Audit, 2026-11-29)

> Source: `REMAINING-WORK-NOV-29.md` (read-only cross-repo audit across `mls-server`, `mls-client`, `mls-admin`). Kept in `docs/ai/plans/active/` so every session can check what is left and what comes next.
>
> **Current priority order (owner, 2026-12-01):**
> 1. **MLS Admin Redesign** (`docs/design/mls-admin-console-design/`) — redesign all backend-supported screens + bulk email UI shell ready for backend.
> 2. **Email Fixes & Bulk Send** ([PLAN-email-bulk-send.md](PLAN-email-bulk-send.md)) — server fixes + bulk campaigns, then wire into redesigned Emails UI.
> 3. **Remaining launch blockers & backlog** (`B1–B9`, `S1–S10`, `N1–N8`) below.

Effort is a rough guess in working days. "Verified" means read from code or PR history. "Unverified" means taken from a plan or memory and not re-checked against code or a running environment.

---

## Where things stand (as of 2026-11-29)

- No open PRs in server, client or admin. Everything built so far is merged.
- Nov 26 meeting plan: built and merged to `dev` and `main` (server #48/#49, client #56/#57, admin #33/#34). Nov 28 "remove duties disclaimer" is in (client #58/#59). Contact form case workflow is merged into `dev` and into admin `main`, but not into server `main` (see B1).
- Still open from that meeting: R1 EU B2B and R2 non-EU B2B matrix cells (waiting on Maria), the v1/v2-vs-live matrix diffs, and the failing-order Tax panel values. No evidence in code that either was answered.

---

## Blockers for launch

| # | Item | Repo | Effort | Depends on |
|---|---|---|---|---|
| B1 | **Server `main` is behind `dev`.** Admin `main` already ships the contact "cases" UI (admin #36, 15:04 on Nov 27) but server `main` lacks PR #50 (merged to `dev` 14:58, after the dev to main PR #49 at 14:08). Admin `main` will call endpoints the production server does not have. Merge `dev` into `main` on server first. Verified from commit lists. | server | 0.1 | Owner merge. Check whether #50 has a migration first. |
| B2 | **Production env vars missing:** `COMPANY_NIP`, `LEGACY_PRICE_FIELDS`, `BILLING_PROFILE_REQUIRED_ENFORCED`, `CONTACT_INBOX_EMAIL`, `API_PUBLIC_URL` (PayU notify URL), `DPD_*`. Also `VAT_REVIEW_ALERT_EMAILS`. NIP is needed for VIES/Biała lista checks and invoices. Memory is the source; not verified in Railway. | prod env | 0.25 | Owner Railway access |
| B3 | **Production migrations.** Prod must have every migration applied through `20261127110000_add_account_change_direction`, plus the DHL ones (`20260927*`), cancellation (`20261012180000`) and gateway refund (`20261012200000`). Unverified: check `_prisma_migrations` on prod. | prod DB | 0.25 | Owner access |
| B4 | **Accountant answers on VAT.** R1 EU B2B (matrix says reverse charge, meeting said taxed) and R2 non-EU B2B (matrix says not taxed, meeting said taxed). Also invoice VAT on the handling fee, DHL collection fee line (OQ8), input VAT (OQ5). Cells are a matrix edit, not code. Do not launch with wrong VAT. | admin settings | 0.1 after answer | Maria, Biuro Rachunkowe Aarna |
| B5 | **Find why a Polish company got 0%.** Server fixes went in (quote uses billing profile, proxy shipments use matrix), but the root cause was never confirmed. The live matrix was edited twice on Nov 23 with reason "my decision". Use the VAT simulator (admin) with the failing order's route and client type, and compare v1 to live. | admin + server | 0.25 | Owner, with the failing order |
| B6 | **Email sending and templates.** See [PLAN-email-bulk-send.md](PLAN-email-bulk-send.md). Sending works one address at a time and the "template" experience is weak. Real failures to rule out: Brevo IP blocking on Railway Hobby (SMTP is blocked there, so there is no fallback). | server + admin | 1 to 2 | Brevo setting (BREVO-API-ASSESSMENT.md steps 1 to 6) |
| B7 | **Staging drift.** Memory says staging is Render/Netlify; Railway staging is `mls-server-staging.up.railway.app`. Confirm it is live and which commit it runs. Staging and dev share one Neon DB, so migrations hit both. Update memory once confirmed. | infra | 0.1 | Owner |
| B8 | **Real end-to-end test.** The Nov 26 build was "not run against real DB/browser" per memory. Run the test book against staging: quote, book, pay (Stripe and PayU), invoice, VAT per client type, contact form to inbox to reply, business upgrade and downgrade. `handoff/TEST-BOOK-NOV-04.md` is the template; it predates the VAT work. | all | 1 to 2 | B1, B2, B3 |
| B9 | **DHL on production.** Code is merged and `isCustomerVisible` is true, but the `dhl-ecommerce` carrier row `isActive` must be checked in every environment. Unverified on prod. | prod DB | 0.1 | Owner access |

---

## Email: what is wrong and what is missing (verified in code)

Detailed implementation plan lives in [PLAN-email-bulk-send.md](PLAN-email-bulk-send.md).

| Piece | What | Repo | Effort |
|---|---|---|---|
| E1 | New bulk send endpoint / campaigns (`POST /api/admin/emails/campaigns`): recipients as user IDs, segment, or pasted emails; subject and body; per-recipient variable substitution; dedupe; cap on batch size; throttled sending; per-recipient sent/failed. | server | 1 |
| E2 | Audit log entry per bulk send; store campaign + per-recipient send record so failures can be retried / resumed. Additive migration. | server | 0.5 |
| E3 | Fix template cache (clear on upsert) and make saved templates usable in the composer with server-rendered preview. | server | 0.25 |
| E4 | Composer UI: recipient builder (Pick users, Segment, Paste emails), variable chips, "Start from saved template", server preview, confirm dialog with count, History tab. | admin | 1.5 to 2 |
| E5 | Unsubscribe and consent. Marketing bulk mail needs opt-out under GDPR/PECR rules; service notices do not. Owner decision. | server + admin | 0.5 to 1 |

---

## Should do

| # | Item | Repo | Effort | Depends on |
|---|---|---|---|---|
| S1 | **Country detection (Nov 7 plan C2).** `proxy.ts` has no geolocation or country cookie. Region default still relies on the old guess. Needs a 1-hour Vercel geo headers spike (prod is Vercel). | client | 0.5 to 1 | Hosting decision |
| S2 | **Turn off legacy price fields.** Server still emits deprecated fields unless `LEGACY_PRICE_FIELDS=false`. Confirm client and admin do not read them, then flip in prod. Partly overlaps B2. | server + client + admin | 0.5 | B8 |
| S3 | **DHL Phase 5 and 6.** Nightly DHL parameter cache, customer export drop-off behind `DHL_EXPORT_DROPOFF_ENABLED` (flag not in code), DHL docs. | server | 2 to 3 | DHL account holder items 1, 3, 5, 7, 8, 9; accounting OQ5 and OQ8 |
| S4 | **DPD go-live.** Adapter and rate card CSV import built. Still needs client to import the rate card and `DPD_*` env on prod. Pickup points, courier availability, handover protocol are documented, not built. | server + admin | 0.5 (go-live), 3+ (extras) | Client data, B2 |
| S5 | **Momentum Nigeria to EU launch checks.** Carrier must be activated, naira rate and WhatsApp set in admin, manual fulfilment tested. Paystack is not built, so NGN stays disabled. | admin config | 0.25 | Owner |
| S6 | **Manual fulfilment gaps.** Not built: automatic courier booking from the pickup choice for automatic carriers, FedEx pickup re-pricing, carrier change on label upload, Momentum event timeline. Labels are stored as data URLs, not S3. | server + admin | 2 to 3 | Owner priority call |
| S7 | **Open questions from the Nov 26 plan:** legal name wording, contact inbox address, hide rule choice (built as both speed and keyword), intra-EU customs relaxation (HS code asked on any cross-country shipment), blocking downgrade with unfinished orders (built only for unpaid). Confirm each. | all | 0.1 each | Owner |
| S8 | **Hardening from the Brevo assessment:** alert on failure with no fallback, no 3 SDK retries on 401/403, invoice PDF attachments over the API path, align `docs/setup-instructions.md` SMTP names. | server | 0.5 to 1 | B6 |
| S9 | **Docs are stale.** `PROJECT-PROGRESS.md` is dated Oct 12. Server `MEMORY.md` and `HANDOFF.md` still describe Oct 14 and `7.0.0`; `changelog.md` is still "Unreleased" for 7.1.0 and the Nov work. `package.json` was not bumped. Release 7.1.0 properly. | server | 0.25 | After B8 |
| S10 | **Quality debt from the Oct list.** Unverified whether done: lint problems on client, tests and CI on client and admin, missing admin routes in the API spec. | client + admin | 1 to 2 | |

---

## Nice to have

| # | Item | Repo | Effort |
|---|---|---|---|
| N1 | Guest booking then claim into an account, rebook, returns, claims, SMS shipment updates | client + server | 5+ |
| N2 | Finance views: carrier payables, commission, daily profit and loss, accounting export | admin + server | 3 to 4 |
| N3 | Support console: reply templates, escalations, claims | admin | 2 to 3 |
| N4 | Bulk CSV import and bulk status updates; driver pickups and manifests | admin | 3 |
| N5 | InPost as a third carrier | server | 3 to 5 |
| N6 | Insurance as an option (Momentum does not insure; verify "insured as standard" copy is gone) | all | 1 to 2 |
| N7 | Per-carrier automatic label switch, starting with DHL after manual testing | admin config | 0.25 |
| N8 | AI address upload (deferred by client) and long-term vision items (delay alerts, forecasting, carbon, live chat) | all | not planned |

---

## Suggested launch order (after Redesign & Bulk Email)

1. B1 (merge server `dev` to `main`), then check B7.
2. B6 delivery check (Brevo IP setting), E3 cache fix.
3. B2 and B3 on production, B9.
4. B8 test run on staging, with B5 using the VAT simulator.
5. E1–E4 (bulk email), ship as server PR then admin PR.
6. B4 when Maria answers.

Merge order always: server, client, admin; PRs target `dev`; never push to remote `mls`.
