---
doc: PLAN-email-bulk-send
status: implemented
created: "2026-11-29"
recorded_in_repo: "2026-12-01"
implemented: "2026-12-02"
purpose: "Email fixes and bulk send (campaigns, recipient builder, per-recipient variables, throttling, history) across mls-server and mls-admin"
---

# Email Fixes and Bulk Send — Plan

> Source: `EMAIL-BULK-SEND-PLAN.md` (2026-11-29). Repos: `mls-server` (main work), `mls-admin` (composer UI). `mls-client` is not touched.
> **Execution order (owner, 2026-12-01):** MLS Admin redesign first (including designing the bulk email UI shell ready to go), then implement this plan starting with `mls-server` and wiring `mls-admin`.

## 1. What is wrong today (read-only root cause)

| # | Finding | Where | Effect |
|---|---|---|---|
| A | Failed send returns only "The email could not be delivered", with no cause. Real cause (Brevo 401 "unrecognised IP", unverified sender, bad key) goes to Railway log and alert email only. | `admin-email.controller.ts` (502 branch), `email.service.ts` `sendEmail` returns `false` | "Sending is not working" with no way to see why. Likely live cause: Brevo Authorized IPs block. |
| B | Every email's plain-text part is fixed line "Please view this email in a HTML compatible viewer." | `email.service.ts` `sendEmail` (`text \|\| ...`), both Brevo and SMTP | Spammy to filters, bad inbox preview, no readable text version. |
| C | Composer has no variables. Example messages use "Hello [Name]" requiring manual edit per recipient. | `mls-admin/lib/email/example-messages.ts`, `app/dashboard/emails/page.tsx` | Template never fills in the person. |
| D | Templates tab disconnected from sending. Saved templates cannot be picked in composer, render in `main.hbs` instead of generic message layout, compiled copy cached forever (needs restart). Dialog advertises `{{name}}` but nothing supplies it. | `email.service.ts` `compileTemplate`/`templateCache`, `admin-email.controller.ts` `upsertTemplate` | Templates look broken. |
| E | Preview is hand-copied layout in admin (`lib/email/message-layout.ts`) using CDN banner URL, while server uses `API_PUBLIC_URL/assets/mail-header.png`. | admin `message-layout.ts` vs server `message.hbs`/`headerImageUrl` | Preview can drift from sent email. |
| F | One recipient only (`to` is a single email). | `sendOneOffSchema` | No bulk send. |

## 2. Fix part (server first, ~0.5 day, no migration)

1. **Say why it failed:** `/admin/emails/send` returns 502 with plain-language cause from `describeEmailError`. Admin shows it in toast.
2. **Real plain-text part:** Derive text from HTML (strip tags, keep links as `text (url)`, keep list items and paragraph breaks) whenever no text is supplied.
3. **Template cache:** Saving a template clears its compiled copy; remove "restart" warning from admin UI.
4. **Server-rendered preview:** New `POST /api/admin/emails/preview` returns exact HTML server would send (with sample variable values). Admin preview uses it (debounced); delete `lib/email/message-layout.ts`.
5. **Saved templates in composer:** "Start from" lists saved templates next to examples; choosing one loads subject and body.
6. **Inline images & file attachments (single + bulk):**
   - **Inline images:** Preserve `<img>` tags in `bodyHtml` (hosted `https://` URLs and uploaded inline images up to 2 MB; convert data-URI images to CID inline attachments or hosted assets on send so Gmail/Outlook render them reliably).
   - **File attachments (PDF, images, CSV, XLSX, DOCX):** Accept `attachments` on `POST /admin/emails/send` and `POST /admin/emails/campaigns` (base64 or multipart, max 10 MB per file / 15 MB total to stay under Brevo's 20 MB limit), forward to Brevo `attachment` array / SMTP `attachments`, and persist attachment metadata (or object reference) on `EmailCampaign` so background sends and resumes include them.
7. Tests for text extraction, error mapping, cache clear, inline images, and attachment validation; update docs & changelog.

## 3. Bulk send domain model (additive migration `add_email_campaigns`)

- `EmailCampaign`: `id, subject, bodyHtml, preheader?, fromName?, status (QUEUED | SENDING | COMPLETED | CANCELLED | FAILED), stoppedReason?, createdById?, createdByName?, createdAt, startedAt?, finishedAt?`
- `EmailCampaignRecipient`: `id, campaignId, email (lower-cased), name?, userId?, status (PENDING | SENT | FAILED), error?, sentAt?`, `unique(campaignId, email)`
- Counts (`sent`, `failed`, `pending`) computed from recipient rows, never stored.
- State machine: `QUEUED -> SENDING -> COMPLETED | CANCELLED | FAILED`; `CANCELLED/FAILED -> QUEUED` (Resume moves `FAILED` back to `PENDING`).

## 4. Recipients (three sources, merged and de-duplicated)

1. **Pick registered users:** search by name, email or code (`GET /admin/users?search=`), multi-select.
2. **Segment:** server-resolved filter (account type individual/business, verified only) with live count.
3. **Pasted emails:** comma/semicolon/space/newline separated, optional `Name <email>`.

Dry-run `POST /admin/emails/campaigns/resolve`: lower-case & trim, validate, dedupe (first source wins), enrich matching account name/userId, exclude invalid/duplicate/banned with reasons, cap 2,000 per campaign.

## 5. Variables

Click-to-insert chips in composer (HTML-escaped purpose-built substitution, not full Handlebars; unknown variables block sending):

| Variable | Value | Fallback if empty |
|---|---|---|
| `{{name}}` | full name | `there` |
| `{{firstName}}` | first word of name | `there` |
| `{{lastName}}` | rest of name | empty |
| `{{email}}` | address | n/a |
| `{{userCode}}` | account code | empty |
| `{{companyName}}` | company (business accounts) | empty |

Supports custom inline fallback: `{{firstName | friend}}`.

## 6. Sending, throttling & circuit breaker

- `POST /campaigns` returns `202 Accepted`; background loop sends individually (no shared To/CC/BCC).
- Pace: 5 concurrent, ~12 emails/sec ceiling, DB batches of 20.
- Circuit breaker: 5 consecutive failures stops campaign as `FAILED` with cause; suppresses per-email admin alerts.
- Auto-resume `QUEUED`/`SENDING` on server start (only `PENDING` rows sent). Audit log on create/cancel/resume.

## 7. API (`/api/admin/emails`, `email:read` / `email:write`)

- `GET /variables`
- `POST /preview`
- `POST /campaigns/resolve`
- `POST /campaigns`
- `GET /campaigns`
- `GET /campaigns/:id`
- `POST /campaigns/:id/cancel`
- `POST /campaigns/:id/resume`
- Existing `POST /emails/send` stays intact (with clearer error).

## 8. Admin UI (`mls-admin`)

Designed during the MLS Admin Redesign (`EmailCompose.dc.html`, `EmailReview.dc.html`, `EmailResult.dc.html`, `EmailTemplates.dc.html`), then wired to the new endpoints once `mls-server` ships:
1. Recipients builder (searchable paginated Users dropdown, multi-select Segments dropdown, Paste emails) + skipped summary.
2. Message editor (Start from examples & saved templates, subject, preheader, rich text with inline image upload/URL, variable chips, and file attachments picker for PDF/images/CSV/XLSX/DOCX up to 10 MB/file & 15 MB total).
3. Server-rendered preview with "Preview as" picker + attachment footer strip; delete `lib/email/message-layout.ts`.
4. Confirm dialog with exact recipient count and attachment summary.
5. History tab (progress polling every 3 s, per-recipient results, Cancel & Resume).

## 9. Decisions needed before server build

1. Confirm plan scope (or anything to cut).
2. Cap of 2,000 recipients per campaign: OK?
3. Fallback word `"there"` (`"Hello there,"`) vs `"Customer"`?
4. Marketing consent: service notices only for now, or add unsubscribe list in same build?
5. Check Brevo > Settings > Security > Authorized IPs & Railway staging logs to confirm root cause A.
