# Changelog

All notable changes to this project "Momentum Logistics Service" will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased] - 2026-12-16 - Naira (NGN): Momentum lanes priced in naira, earnings in three currencies

**Requires:** `mls-server` branch `claude/paystack-ngn` (accepts `chargeCurrency: "NGN"` and NGN discount codes). NGN reaches customers only while the server has Paystack on.

- **Changed**: Momentum Rates (`app/dashboard/momentum/page.tsx`): Nigerian naira is now selectable for a lane. The field reads "Prices typed in" and explains that customers can still pay in PLN, EUR or NGN, converted by the server at the NBP rate. `MomentumChargeCurrency` (`types/settings.ts`) includes `"NGN"`.
- **Changed**: Dashboard Revenue (`app/dashboard/page.tsx`) always lists PLN, EUR and NGN (0 until earned), each on its own and never summed; NGN is formatted `₦` with `en-NG`.
- **Changed**: Discount codes (`app/dashboard/discounts/page.tsx`, `types/discount.ts`) can be fixed amounts in NGN.
- Verification: `bunx tsc --noEmit` (0 errors) and `bun run lint` (0 errors).

## [Unreleased] - 2026-12-10 - Super Admin TOTP-first sign-in with email OTP fallback

**Requires:** `mls-server` `POST /api/admin/auth/identify` returning `method: "TOTP"` when the Super Administrator has a confirmed authenticator enrolled.

- **Changed**: `AdminAuthMethod` (`types/auth.ts`) now includes `"TOTP"`; `OtpChallenge` and `requestOtp` (`lib/api/auth/index.ts`) carry `expiresInSeconds`.
- **Changed**: `LoginPage` (`app/login/page.tsx`) routes `method === "TOTP"` straight to the authenticator step without waiting on an emailed code, and shows a **Send a code to my email instead** action on the `totp` step that calls `POST /admin/auth/otp/request`, stores the returned `challengeId`, starts the resend cooldown, and switches to the `otp` step.
- **Changed**: on the `otp` step, **Use an authenticator app** and **Use a backup code** links render only when `identity.method === "TOTP"` (avoiding dead-end TOTP links when no authenticator is enrolled).
- **Changed**: updated `useRequestOtp` (`hooks/auth/use-auth.ts`) success toast wording (`"A sign-in code is on its way."`) to fit both on-demand requests and resends.
- Verification: `bunx tsc --noEmit` (0 errors) and `bun run lint` (0 errors, 0 new warnings in touched files).

## [Unreleased] - 2026-12-11 - "What are you shipping?" on staff-created shipments

**Requires:** `mls-server` branch `feat/6-shipment-categories` (sets the DHL code from `customs.itemCategory` on the proxy create).

- **Added** (#6): the Package step of Create shipment asks "What are you shipping?" with Olakunle's 15 categories plus Gift and Return Goods, and won't continue without one. It is sent as `customs.itemCategory`; the server sends DHL that category's own code, or Other (9) when DHL has none.
- **Added**: the fulfilment booking view shows "What's in the parcel", with the DHL code it was sent as when that differs (e.g. "Local Herbs, sent to DHL as Other (9)"). Older shipments show DHL's name for their code.
- **Added**: `lib/shipment-categories.ts`, the same list as the server and client.
- Not shown on the shipments list sheet: the list endpoint does not return customs.
- Verification: not run here (dependencies not installed in the agent workspace); run `bunx tsc --noEmit` and `bun run lint`.

## [Unreleased] - 2026-12-11 - Delivery options, hub handling, and a clearer multi-leg lead record

**Requires:** `mls-server` branch `feat/5-8-tiers-handling` (`PUT /api/admin/settings/hub/tiers`, `tierWindows` on `GET /api/admin/settings/hub`, `unusedRoutes` and `via` on `GET /api/admin/leads`).

- **Added** (#5): "Delivery options" card on Hub and routing (`components/hub/tier-windows-card.tsx`). Staff set the business-day window customers see for Express, Economy and Ground (defaults 3-5, 5-7, 7-10). Checks the same rules as the server before saving.
- **Changed** (#8): the sorting centre sheet's "Dwell days" is now "Hub handling" with Same day (1 day: second leg created on arrival, picked up next day), Next day (2 days) and Custom. Still saves `dwellDays`; the table and active centre card say "Handling".
- **Changed** (#3): a multi-leg option is badged "Multi-leg, N legs" and shows the journey: pickup, the Momentum centre (name, city, country), drop-off. Each leg lists carrier rate, commission, VAT and leg total. Direct options are unchanged.
- **Added** (#3): "Searched but not shown" lists every route that was priced but not offered, with its price, days and the reason, and opens to show its legs. Older leads have none.
- **Types**: `TierKey`, `DayWindow`, `TierWindows`, `HubConfig.tierWindows` in `types/hub.ts`; `AdminHubCentre`, `AdminUnusedRoute`, `AdminLead.unusedRoutes`, and the Express / Economy / Ground tier keys (legacy kept) in `types/admin-user-resources.ts`. `setTierWindows` and `useSetTierWindows`.
- Verification: not run here (dependencies not installed in the agent workspace); run `bunx tsc --noEmit` and `bun run lint`.

## [Unreleased] - 2026-12-11 - Lead record shows every option the customer saw, leg by leg

**Requires:** `mls-server` `quoteOptions` on `GET /api/admin/leads` (branch `feat/3-lead-quote-breakdown`). Without it the new card says no options were saved.

- **Added**: "Options the customer saw" card (`components/shipments/quote-options-card.tsx`) in the estimate sheet (`components/shipments/estimate-detail-sheet.tsx`), used on Leads and on a user's estimates. Each option (Fastest, Balanced, Economy) shows direct or via hub, transit days, carrier price, markup, VAT and customer total, then each leg with carrier, service, from and to country, days, carrier price, markup, VAT and leg total.
- **Changed**: the old "Rates" card is now titled "Direct carrier rates", since it only ever listed direct carrier rates.
- **Types**: `AdminQuoteOption`, `AdminQuoteOptionLeg` and `AdminLead.quoteOptions` in `types/admin-user-resources.ts`.
- Verification: not run here (dependencies not installed in the agent workspace); run `bunx tsc --noEmit` and `bun run lint`.

## [Unreleased] - 2026-12-11 - Staff no longer signed out when getting rates; address step matches the quote API

**Requires:** `mls-server` admin quote route `POST /api/admin/shipments/quote` (branch `fix/admin-quote-logout-and-address`).

- **Fixed**: Create Shipment "Get rates" (`app/dashboard/shipments/new/page.tsx`, `lib/api/shipping/index.ts`, `types/shipping-estimate.ts`) now calls the admin quote route with the selected customer's `targetUserId`. It used to call the customer route `/shipments/get-shipping-quote` with the staff token, which the server rejects with 401 since customer tokens changed in server v6.0.0, and that 401 signed staff out mid-quote.
- **Fixed**: the API client (`lib/api/index.ts`) only ends the staff session on a 401 from an `/admin/` route, so a 401 from any other route can no longer sign staff out.
- **Fixed**: the address step asks only for what the quote API needs. State / Province is required only for US and CA, Postal code is optional for countries without postal codes, all-zero codes such as `00-000` are flagged, and a failed quote shows the server's reason (for example `dropoff.postalCode: Postal code is required`) instead of a generic message.
- Verification: not run here (dependencies not installed in the agent workspace); run `bunx tsc --noEmit` and `bun run lint`.

## [Unreleased] - 2026-12-04 - Commissions cap, RC VIES review/policy, OSS VAT & VIU-DO export

**Requires:** `mls-server` migration `20261204120000_add_max_cap_and_oss_vat` and new OSS/VAT policy endpoints.

- **Added**: `Maximum commission (PLN)` (and manual EUR override) inputs in `GlobalCommissionSheet`, `ThresholdEditor` (carrier fallback + 4 routes), and Settings safety-net summary; `maxCapEnabled` toggle and capped/floor badges in `/dashboard/commissions` calculator.
- **Added**: **OSS Rates** tab (`components/vat/oss-rates-tab.tsx`) under `/dashboard/vat-rules` with inline 26-country editing, dynamic **TEDB `.xlsx`/`.csv` upload & column-mapping wizard** (`components/vat/oss-upload-dialog.tsx`), Add New Version / Replace Active modes, revert, and safe deletion of inactive old versions.
- **Added**: **Export VIU-DO CSV** quarterly dialog (`components/vat/viu-do-export-button.tsx`) on both `/dashboard/vat-rules` (`OSS Rates` tab) and `/dashboard/invoices` header.
- **Added**: `OSS` option in VAT matrix, `RC_VIES_INVALID` review actions (`Re-check VIES`, `Convert to B2C`, `Override & release RC`) in `/dashboard/vat-reviews`, `RC VIES failure policy` selector in Settings → Billing, and VIES proof / `PL7272893300` / `np.` / OSS details in `InvoiceDetailSheet` and `ShipmentTaxPanel`.
- Verification: `bunx tsc --noEmit` and `bun run lint` pass (0 errors).

## [Unreleased] - 2026-12-02 - Payment gateway settings and force-delete dialog reset

**Requires:** `mls-server` payment gateway settings endpoints (`GET/PUT /api/admin/settings/payment-gateways`) and `DELETE /api/admin/shipments/:id?force=true` query parsing fix.

- **Added**: **Payment gateways** settings card (`components/settings/payment-gateways-section.tsx`) under Settings → Money to toggle Stripe, PayU Poland, and automatic failover, showing live env configuration badges (`Configured` / `Keys missing`).
- **Added**: `PaymentGatewaySettings` types, `getPaymentGatewaySettings` / `updatePaymentGatewaySettings` API helpers, and `usePaymentGatewaySettings` / `useUpdatePaymentGatewaySettings` hooks.
- **Fixed**: `ConfirmDialog` (`components/ui/confirm-dialog.tsx`) now resets its `Force Mode` toggle back to `false` when closed or confirmed so a previous force-delete selection does not persist to subsequent dialogs.
- Verification: `bunx tsc --noEmit` and `bun run lint` pass (0 errors).

## [1.21.1] - 2026-12-01 - Manual label uploader, S3 download, replace and resend

**Requires:** `mls-server` manual label S3/R2 storage and download/resend endpoints (migration `20261201030000_add_shipment_label_storage_key`).

- **Added**: drag-and-drop PDF uploader (`components/fulfilment/manual-label-form.tsx`) migrated to Zod + `react-hook-form`, showing filename, size, clear action, and `%PDF`/5 MB validation.
- **Added**: **Replace label** (`ReplaceLabelSheet`) and **Resend label email** actions on `ShipmentDetailSheet` for manually fulfilled shipments (`PICKUP_SCHEDULED`, `AWAITING_DROPOFF`), plus authenticated PDF download via `GET /api/admin/shipments/:id/label`.
- **Changed**: structured external-portal booking copy UX (`components/fulfilment/booking-details.tsx`) with individual copyable address/package/customs fields and copy button on `customTrackingNumber`.
- **Fixed**: sender contact in `PrepareLabelSheet` now reads from `customerCollectionAddress ?? pickupAddress` instead of hardcoding `pickupAddress.contact`; `handoverPreference.notes` is now rendered in `handoverText()`.
- Verification: `bun run lint` passes (0 errors, 0 warnings in app code); `bunx tsc --noEmit` has 0 errors in app code (only pre-existing stale `.next/dev/types/validator.ts` entry for removed `tax-rules`).

## [1.21.0] - 2026-11-27 - Messages as cases, rich text replies

**Requires:** the `mls-server` PR for the contact case workflow (migration `20261127140000_contact_case_workflow`). Merge the server PR first; without it the Read and Resolved statuses and rich replies fail.

- **Changed**: **Messages** are cases with four statuses: New, Read, Answered, Resolved (Closed is now Resolved). Filter by any status; each row shows a coloured status. Opening a new case marks it Read. Buttons: Mark read, Mark resolved, Reopen.
- **Added**: replies are written in the rich text editor (headings, lists, links, bold) and emailed to the customer in the branded layout with their message quoted. The case becomes Answered and the reply stays in the thread.
- **Added**: **Log a customer reply**: replies by email are not tracked, so paste the customer's email onto the case; it appears in the thread and the case goes back to New.
- Verification: `bunx tsc --noEmit` and `bun run lint` pass; not exercised against a running server or in a browser.

## [1.20.0] - 2026-11-27 - Messages inbox, account changes, VAT simulator, hide slow options

**Requires:** `mls-server` PR #48 (contact messages, account change direction, hide rules and VAT simulator; two migrations). Merge the server PR first. Without it the new pages and panels show errors.

- **Added**: **Messages** (`/dashboard/messages`): contact-form messages with a status filter and search, a detail panel with the conversation, status change (New, Replied, Closed) and a reply form that emails the sender from the company address. Sidebar badge shows new messages. Needs `inquiries:read` to view and `inquiries:write` to reply.
- **Changed**: **Business Upgrades** is now **Account Changes**. A column shows whether the customer asked to become a business or to go back to individual (with their reason), and approving a downgrade explains what it clears. New switch "Allow business accounts to return to individual" (off by default).
- **Added**: Settings card **Hide slow options**: hide carrier options slower than N days, or whose name contains a keyword.
- **Added**: **Simulator** tab on VAT Rules: pick from and to country and client type to see the VAT code under the live matrix, the matrix version, and whether it differs from the built-in defaults.
- Verification: `bunx tsc --noEmit` and `bun run lint` pass; not exercised against a running server or in a browser.

## [1.19.0] - 2026-11-16 - VAT matrix, VAT review, exchange rates, hidden services

**Requires:** `mls-server` PR #45 (VAT matrix, NBP rates, hidden services, tax snapshot; migration adds three tables) and PR #46 (billing profile, tax ID checks, held orders; second migration). Merge the server PRs first. Without them the new pages show errors.

- **Added**: **VAT Rules** (`/dashboard/vat-rules`, replaces Tax Rules). A 7 route by 4 client type grid with a VAT code per cell (23, 0, RC, NP, NP_REVIEW), an optional "if via Poland" code, an "accountant pending" marker, editable Polish and English invoice wording per code, and the list of country pairs that transit Poland. Publishing creates a new version and needs a reason; the confirmation lists every changed cell. A History tab lists all versions, compares any with the live one, and reverts (as a new version). Needs `staff:read` to view and `staff:write` to publish.
- **Added**: **VAT Review** (`/dashboard/vat-reviews`) with a sidebar badge: orders accepted at 0% VAT pending accountant review, and orders held because Biała lista or VIES could not be reached. Resolve with a required note; the customer's price never changes.
- **Added**: Settings cards **Exchange rates** (rate in use, NBP date, stale warning, automatic or manual rate, EUR buffer percent, refresh now, recent rates), **Hidden carrier services** (for example FedEx `INTERNATIONAL_FIRST`), **VAT review alerts** (recipients) and **Billing details** (require billing details switch, registry status, and the address-proof setting shown disabled as "not available yet").
- **Added**: Shipment sheet **VAT and price breakdown**: client type, route, VAT code and matrix version, tax ID check and reference, review and 0% proof status, quote exchange rate, and the admin-only carrier cost and margin. Invoice sheet shows the VAT code and note and, for EUR invoices, the NBP rate and VAT in PLN. User page shows the saved billing details and the last tax ID check.
- **Changed**: The invoice sheet no longer falls back to the carrier price when an invoice has no net total.
- **Removed**: Tax Rules page and the DHL "Add VAT to the collection fee" switch. The server ignores that setting now: the matrix decides VAT.
- Not built (needs server support): a shipment list filter for "0% without proof".
- Verification: `bunx tsc --noEmit`, `bun run lint` and `next build` pass; not exercised against a running server.

## [1.18.0] - 2026-11-05 - Reset staff passwords, forced and limited password change

**Requires:** `mls-server` with staff password reset (migration `20261105210000_add_staff_password_reset`). Without it the Reset Password action returns 404 and the profile has no `mustChangePassword`, so nothing is locked.

- **Added**: **Reset Password** in the Staff list actions (needs `staff:write`; not shown for the Super Administrator or suspended staff). After a confirmation, the member is emailed a random temporary password and signed out everywhere. A "Temporary password" badge shows until they replace it.
- **Added**: **Forced password change** (`components/force-password-change.tsx`, wraps the dashboard layout). While the profile says `mustChangePassword`, the console shows only the change form (and Sign out) instead of the dashboard, because the server refuses every other route.
- **Changed**: **Change password** (profile drawer, Security) shows the new rules (10-72 characters with upper, lower, number, symbol; a confirm field), the date the next change opens up (once every 30 days), and disables the form until then. Rules mirror the server in `lib/password-policy.ts`.
- Verification: `bunx tsc --noEmit` and `bun run lint` pass; not exercised against a running server.

## [1.17.0] - 2026-11-04 - Fulfilment for many carriers at once, Momentum without a carrier system

**Requires:** `mls-server` with bulk fulfilment and the Momentum rate card (data migration `20261104160000_fold_global_fulfilment_switch`). Merge the server first.

- **Added**: **Fulfilment** on the Carriers page (`components/carriers/fulfilment-mode-dialog.tsx`). Choose Automatic or Manual, tick one, several or all carriers, apply. Each carrier's own setting is saved, so its carrier sheet shows the same. A new **Fulfilment** column shows each carrier's mode. Momentum is always Manual and cannot be ticked for Automatic.
- **Changed**: **"Manual for all carriers" is gone from Labels to prepare.** It overrode carriers without changing their own setting, so carrier sheets still said Automatic. The server migration turned it into each carrier's setting (every carrier Manual where it was on). The page keeps the business hours and points to Carriers > Fulfilment.
- **Added**: **Rate Card tab for Momentum** (Carriers > Momentum): optional weight bands per route (`NG`, `EU` or a country) and service, priced for the whole shipment, on top of the per-kg prices. The template download has example rows. FedEx and DHL quote live from their own systems, so they have no rate card.
- **Changed**: **Preparing a Momentum shipment** needs no carrier details: "No label" is the default, the tracking number is the shipment's MLS number (editable), and the button reads "Mark as booked and email the customer".
- **Added**: **Override status** takes an optional location and a note for the customer. Both show on the customer's tracking page (Momentum's timeline is built from these steps) and in the status email.
- Verification: `bunx tsc --noEmit`, `bun run lint` and `next build` pass.

## [1.16.0] - 2026-11-04 - Labels to prepare (manual fulfilment)

**Requires:** `mls-server` with manual fulfilment (migrations `20261104120000_add_manual_fulfilment` and `20261104150000_add_carrier_tracking_url`).

- **Added**: **Labels to prepare** (`app/dashboard/fulfilment/page.tsx`, sidebar entry with a count badge). Paid shipments of carriers in manual mode, oldest first, with how long each has waited. "Prepare label" opens a sheet with everything needed to book on the carrier's website (both addresses and contacts, packages, customs, the customer's pickup or drop-off choice, price paid and carrier cost), each with a copy button, and a form: the label as an uploaded PDF (5 MB max) or a pasted https link, carrier tracking number, optional carrier tracking link (shown to the customer and on the shipment sheet), pickup (day, window, confirmation) or drop-off, optional service and notes. Saving emails the customer the label and turns tracking on. The page also holds **Manual for all carriers** and the **business hours** customers are told.
- **Added**: **Fulfilment switch on each carrier** (Carriers, open a carrier, Profile): Automatic or Manual. Momentum shows Manual and cannot be changed.
- **Added**: **Email customer** on the shipment sheet (needs `email:write`). It opens Emails, Send an email, with the customer's address and "Your shipment <MLS number>" filled in (`/dashboard/emails?to=&subject=`).
- **Added**: status **Label To Prepare** (`LABEL_PENDING`), a "Prepare label (manual)" button on the shipment sheet, and the bypass toast "Paid, sent to manual fulfilment".
- Verification: `bunx tsc --noEmit`, `bun run lint` and `next build` pass.

## [1.15.1] - 2026-11-04 - Momentum in the carrier adapter list

- **Fixed**: **Momentum Logistics is in the carrier slug list** (`lib/api/carriers/constants.ts`). Its adapter is `momentum`, which the "Slug must include the carrier name" rule for custom slugs refused (it wanted `momentum-logistics`, which matches no adapter). Pick "Momentum Logistics" from the slug list instead. The server now also repairs that slug by itself at boot.
- Verification: `bunx tsc --noEmit` and `bun run lint` pass.

## [1.15.0] - 2026-11-04 - Momentum prices in the currency customers pay

**Requires:** `mls-server` with Momentum settings version 2 (prices in the charge currency, `plnPerEur`, `/health` carriers). Merge the server first.

- **Changed**: **Momentum Rates prices are typed in the currency customers pay.** Each route has "Customer pays in" (Euro, Polish złoty; Nigerian naira is listed but disabled until a naira gateway exists), and every price field's label and placeholder use that currency. Changing the currency converts the current prices with your reference rates as a starting point and asks you to check them, or clears them when there is no rate. Nothing is converted when customers are quoted.
- **Added**: **Reference rates** (naira per €1, złoty per €1). They only show equivalents under each price ("≈ ₦23,000") and in the preview, and suggest prices on a currency change.
- **Changed**: **"Not configured" explains itself.** For a carrier that needs no credentials (Momentum) the carrier sheet and the Momentum Rates page say the server is an older build and to redeploy; the server's `/health` lists the carriers it can quote.
- Verification: `bunx tsc --noEmit`, `bun run lint` and `bun run build` pass. Not checked in a browser against a running server.

## [1.14.0] - 2026-11-04 - Momentum charge currency, plainer commission help

**Requires:** `mls-server` with the Momentum charge-currency change (`chargeCurrency` per lane). Against an older server the picker is ignored on save.

- **Added**: **"Customer pays in"** on each Momentum Rates lane: Euro (default) or Polish złoty. Every customer on that route is charged in it. Naira is not offered until a naira gateway (such as Paystack) exists.
- **Changed**: **Commissions page explains each mode in plain words** with a worked example under the mode picker (Target uplift: 100 → 130 including VAT; Fixed markup: 100 → 120 + VAT; No commission: 100 + VAT), and the safety-net switch says why it exists.
- Verification: `bunx tsc --noEmit` and `bun run lint` pass.

## [1.13.0] - 2026-11-04 - Momentum rates

**Requires:** `mls-server` with PR #25 (`GET/PUT /admin/settings/momentum`). Against an older server the page says the server does not know Momentum rates yet.

- **Added**: **Momentum rates** (`/dashboard/momentum`, Finance in the sidebar, `staff:read` to view, `staff:write` to save). Prices for Momentum's own Nigeria <-> EU-27 service. Each direction has a standard price per kg (₦ for Nigeria -> EU, € for EU -> Nigeria), a minimum weight, an optional flat fee under the minimum, standard days, and an optional express price per kg with express days. While express is empty, customers see "Express shipping also available" with a contact link. Shared settings: the online price limit (30 kg by default; heavier shipments get "Request a quote" instead of a price), the support WhatsApp number those buttons open, naira per €1 (Nigeria -> EU is not quoted until it is set), weight rounding step, and the dimensional weight switch (off) with its divisor. A preview shows the net price for a chosen weight in both directions, with the naira price converted to euros. The page shows whether the Momentum carrier is active and warns that booking needs manual fulfilment (W6).

## [1.12.0] - 2026-11-04 - Staff payments and commissions

**Requires:** `mls-server` with PR #24 (settlement pipeline, `retry-label`, commission modes and `commission/preview`). Against an older server the bypass still marks the shipment paid the old way, and the Commissions page says the server does not know commission modes yet.

- **Changed**: **Recording a payment by hand** (`components/shipments/bypass-payment-modal.tsx`, `components/shipments/manual-payment-fields.tsx`). "Mark as Paid (Bypass)" is now "Record a payment". Staff pick how the money arrived (bank transfer, cash, on account, waived), give a reference, and add notes (required when waived, D8). The server then runs the same pipeline as a card payment: invoice PAID, payment recorded, label created, customer emailed. The toast says what happened to the label. "Create & bypass" on the new-shipment page uses the same fields.
- **Added**: **Retry label** in the shipment sheet for a paid shipment with no label (`CREATION_FAILED`, or `CREATED`/`PAID` left behind by the old bypass). It asks the carrier again; the payment is never touched.
- **Changed**: **Invoice "Mark as paid"** (`components/invoices/mark-paid-dialog.tsx`) takes the same method, reference and notes. For a shipment's invoice the server creates the label too.
- **Added**: **Commissions page** (`app/dashboard/commissions/page.tsx`, Finance > Commissions, `staff:read` to view, `staff:write` to save). The global mode (Target uplift, Fixed markup, No commission), the target % and the minimum-commission safety net switch; a per-carrier override table (Global or its own mode and target); and a price calculator that asks the server, so it shows exactly what checkout would charge: carrier, handling fee, VAT and total. A note asks for the accountant's confirmation of the VAT base before Target uplift goes live. Settings links to it.
- Verification: `bunx tsc --noEmit`, `bun run lint` and `bun run build` pass. Not checked against a running server in a browser.

## [1.11.0] - 2026-10-17 - DPD

**Requires:** `mls-server` with PR #20 (DPD carrier, rate card endpoints, `isConfigured`). Against an older server the Rate Card tab reports it could not load the card and nothing else changes.

- **Added**: **DPD rate card** (`components/carriers/rate-card-editor.tsx`, `lib/rate-card-csv.ts`). The DPD carrier sheet has a Rate Card tab: the contract price list per lane, service and weight band. Import replaces the whole card from a CSV (comma or semicolon, decimal comma accepted, as Polish Excel saves it); every bad line is listed and nothing is saved until all lines read. Download gives the current card, or an empty template. Editing needs `carrier:write`.
- **Added**: **"Not configured" on carriers the server cannot use** (`app/dashboard/carriers/page.tsx`, `components/carriers/carrier-detail-sheet.tsx`). A carrier whose credentials are missing on the server (DPD before its `DPD_*` env is set) shows a badge in the list and a note in its sheet explaining that it is never quoted, even when active.
- **Fixed**: **Carrier slug list** (`lib/api/carriers/constants.ts`). DHL's slug is `dhl-ecommerce` (was `dhl`, which matches no adapter, so the DHL sheet showed it as a custom slug); `dpd` added.

## [1.10.0] - 2026-10-17 - Post-demo fixes

**Requires:** `mls-server` with PR #19 for the `?shipment=` deep link (the server matches a shipment ID in search) and for the status override answering success once saved.

- **Fixed**: **Status override dialog** (`components/shipments/override-status-modal.tsx`, `components/ui/select.tsx`). The status field grew past the dialog and showed the page through it, because each option's description was inside the text the trigger copies. `SelectItem` takes a `description` shown in the list only; the trigger is full width on a solid background and the list matches its width.
- **Fixed**: **Status override showed an error after saving.** The table is re-read after any outcome, so it shows what the server holds; the server side of this fix is in mls-server PR #19.
- **Fixed**: **Cancellations page "Cannot GET"** (`app/dashboard/cancellations/page.tsx`). The route exists on the server; that message is Express's 404 from an API running an older build. The page now says so in the table ("Deploy the latest server build, then reload") instead of failing silently, and shows the server's message for other errors.
- **Changed**: **One-off emails are sent as "Momentum Logistics Services" by default** (`app/dashboard/emails/page.tsx`). The sender name was empty, so the server's configured name was used, which showed a person's name in the demo. Staff can still change it.
- **Added**: **`/dashboard/shipments?shipment=<id>` opens that shipment's detail sheet**, the link staff alert emails now use (`ADMIN_BASE_URL` on the server).

## [1.9.0] - 2026-10-15 - Rich text emails in the MLS design

**Requires:** `mls-server` with PR #17 (generic message layout). Older servers send the message without the MLS header and footer and ignore `preheader`.

- **Added**: **Rich text editor for one-off emails** (`components/emails/rich-text-editor.tsx`, Tiptap 3). Headings, bold, italic, underline, strikethrough, lists, highlighted note, divider, links, link-as-button, clear formatting, undo and redo. It replaces the plain text box; the message is sent as HTML.
- **Added**: **Live preview** beside the editor (`components/emails/email-preview.tsx`), showing the email inside the MLS header, sign-off and footer exactly as the server renders it (`lib/email/message-layout.ts` mirrors the server's `layouts/message.hbs`).
- **Added**: **Example messages** (`lib/email/example-messages.ts`): "Generic outreach" loads by default, plus "Service update" and "Blank message", chosen from "Start from".
- **Added**: Optional **preview line** (`preheader`), shown after the subject in the inbox.
- **Changed**: After sending, only the recipient is cleared, so the same message can go to the next person.
- **Changed**: Version reconciled: `package.json`, the drawer footer (it still read 1.8.0) and this file read 1.9.0.

## [1.8.1] - 2026-10-15 - DHL label file named after the tracking number

- **Changed**: Downloaded DHL labels are named `MLS-<TRACKING NUMBER>.pdf`, all uppercase, matching the customer site (`utils/label-link.ts`). A multi-leg label is `MLS-<LEG TRACKING NUMBER>-LEG-<N>.pdf`.

## [1.8.0] - 2026-10-14 - Staff Queues, Finance Screens, Settings & Carrier Save Fixes

**Breaking (deployment):** Requires the `mls-server` release from PR #16 (branch `claude/project-thread-bgjeuk`, commit `b0ffd11` or later). The new pages call routes that do not exist on older servers: the cancellation queue, gateway refunds, `PUT /admin/carriers/update-carrier-settings/:id`, `GET /admin/settings/invoice-expiration`, DHL settings and hub handoff.

Builds on 1.7.2 and 1.7.1 below.

- **Added**: **Cancellations** (`/dashboard/cancellations`). Customer cancellation requests with approve or reject and a reason. Approving a paid shipment opens its refund request; voiding the carrier label stays a manual step in the carrier portal.
- **Added**: **Refunds** (`/dashboard/refunds`). Approve sends the money back through Stripe or PayU. A refund the gateway fails returns to the queue with the gateway's reason and a Retry button. "Approve without sending money" (`manual: true`) keeps the old flow for refunds paid out by hand, followed by Mark paid out. The list refreshes every 30 seconds while the gateway settles.
- **Added**: **Settings** (`/dashboard/settings`). One card per server setting group, each checking its own permission: commission safety net (`staff:read`), DHL eCommerce fee, hub handoff default and VAT (`staff:read`), invoice payment window in hours (`shipment:read`) and payment reminder emails (`email:write`). The page guard drops from `staff:write` to `dashboard:read`; cards the admin cannot read say which permission they need.
- **Added**: **Collections** (`/dashboard/collections`). DHL parcels MLS collects from customers; once one is at the hub, staff book DHL's courier on an offered date or record a service-point drop-off.
- **Added**: **Invoices** (`/dashboard/invoices`) with a detail sheet, payments, and CSV export. **Tax Rules** (`/dashboard/tax-rules`) with create, edit (reason kept in the audit log) and deactivate.
- **Added**: **Partner Enquiries** (`/dashboard/inquiries`), **Emails** (`/dashboard/emails`: database templates plus a one-off sender), **Activity Log** (`/dashboard/activity-logs`) and **Business Upgrades** (`/dashboard/business-upgrades`: NIP check, document viewer, approve or reject with feedback).
- **Added**: The shipment detail sheet shows the shipment's history and has a Mark Completed action. Two statuses the server already sends, `AWAITING_MLS_COLLECTION` and `AT_HUB`, now have labels.
- **Fixed**: **Staff "Recent Activity" was a permanent spinner.** It now lists the staff member's last actions from the activity log (N-001).
- **Fixed**: **The global commission sheet never saved.** It sent `minRateThresholdPln`-style names; the server reads `minRatePln`, `minFlatPln`, `isEurManual`, `minRateEur`, `minFlatEur`. Inputs also sent strings where the server's schema requires numbers.
- **Fixed**: **International carrier thresholds never saved.** The form used `international*` field names; the server uses `intl*`.
- **Changed**: **Carrier save is one request.** Profile, commissions and thresholds go to `PUT /admin/carriers/update-carrier-settings/:id` in a single transaction instead of three writes that could half-succeed (N-005). Thresholds are sent only when the admin holds `staff:write`.
- **Removed**: The unused `zustand` dependency (N-009), unused imports and variables across the dashboard, the ignored `force` parameter on two delete handlers (N-002), and every `any` cast. `bun run lint` passes with no problems.
- **Changed**: Version reconciled: `package.json`, the drawer footer and this file read 1.8.0.
- **Changed**: Dialog and sheet forms reset by remounting, and the login background and profile activity list no longer set state inside effects, as the React Compiler lint rule requires.
- **Fixed**: **Super Admin could not type an authenticator code after switching from the emailed code.** Both steps render a field named `code` in the same place, so React kept the emailed-code input, still bound to the old form, and keystrokes never reached the authenticator form. Each sign-in step now keys its own form, so switching steps mounts a fresh field.
- **Note**: `POST /admin/developer-mode` was removed from the server, so no toggle was built.

## [1.7.2] - 2026-10-15 - DHL labels download as a PDF

- **Fixed**: **DHL shipping labels would not open.** DHL eCommerce returns the label PDF itself, which the server stores in `labelUrl` as `data:application/pdf;base64,…`, and browsers refuse to open a data URL in a new tab. The shipment and multi-leg detail sheets now download such a label as `label-<tracking number>.pdf`; FedEx's hosted https link still opens in a new tab. The decision lives in `utils/label-link.ts`.

## [1.7.1] - 2026-10-12 - Super Admin OTP Verification Bound to `challengeId`

**Breaking (deployment):** Requires `mls-server` **v7.0.0 or later** for the
Super Admin's emailed-code sign-in. Staff password sign-in, the authenticator and
backup codes are unaffected.

- **Fixed**: **The Super Administrator could not sign in with an emailed code.** Entering a correct code on the verify step failed with `400 Validation Error — challengeId: Invalid input: expected string, received undefined`. Staff were unaffected, which is why production staff sign-in kept working. Cause: mls-server v7.0.0 closed the attempt-burning hole by making every emailed code its own challenge, named by a `challengeId` returned with it, and made that id mandatory on `/auth/otp/verify`; this client still sent only `{ email, otp }`. Nothing caught it because the client typed the request from its own `OtpVerifyPayload`, which predated the field, and the change only surfaces against a v7 server. Fix: the id returned by `identify` (and by every resend) is held in page state and sent on verify. Verified against staging: the old payload reproduces the 400; the new payload passes validation and reaches the credential check.
- **Changed**: **Resend replaces the challenge.** `/auth/otp/request` now returns a fresh `challengeId`, and only that id verifies the new code, so the page swaps to it on every successful resend. Throttled resends are refused with `429 OTP_THROTTLED`; the server's wait is shown as-is.
- **Changed**: **A throttled lookup never clears a held challenge.** On the throttled path `identify` returns `method: "OTP"` with no `challengeId`, deliberately — handing out the live id would give it to whoever is hammering the endpoint. The page falls back to the challenge it stored for that address and never overwrites a held id with `undefined`.
- **Added**: The challenge is kept in `sessionStorage` (`mls.admin.otpChallenge`, tagged with the address, dropped once `expiresAt` passes), so reloading the page inside the send window does not cost the throttle wait. It is cleared on any successful sign-in, which consumes every live challenge server-side. With no usable challenge — a reload in another tab, cleared storage — the page says a code was requested moments ago, disables Verify, and unlocks Resend when `retryAfterSeconds` runs out.

## [1.7.0] - 2026-09-18 - Passwordless Super Admin, Server-Backed Sessions & Email-First Sign-in

**Breaking (deployment):** Requires `mls-server` **v6.0.0 or later**. Everything
in this release rides on routes that did not exist before it — `/auth/identify`,
`/auth/otp/*`, `/auth/totp/*`, `/auth/backup-code/verify`, `/auth/logout` — and
on sessions being real rows the server can revoke. Against an older server the
login page cannot get past its first step.

Two things were replaced wholesale on the server, and the client follows both:
the Super Administrator's password is gone, and admin sessions are now
server-backed, idle-based, and limited to one per admin.

- **Changed**: **Sign-in is email-first.** One field. `POST /admin/auth/identify` answers with how that address authenticates: `{ method: "PASSWORD" }` opens a password field; `{ method: "OTP", codeSent: true }` opens a code field, the code already on its way; `404 ACCOUNT_NOT_FOUND` and `403 ACCOUNT_INACTIVE` are refused before any credential is collected, each with its own wording — collapsing them would send a deactivated admin hunting for a typo. The previous Staff / Super Admin tab switch existed only because `/otp/request` deliberately gave no signal about which kind of address it had been handed; the lookup makes that choice for the admin instead.
- **Note**: The lookup tells an unauthenticated caller whether an address is an admin and which kind, which the identical-202 `/otp/request` was designed to refuse. Accepted: everything past that answer requires the Super Admin's inbox, authenticator, or a backup code, and the `name` it returns is the role label, not a person. What it buys is that codes are never dispatched to addresses that cannot use them.
- **Added**: **Throttled lookups say so.** A second lookup inside the send window returns `codeAlreadyPending: true` with `retryAfterSeconds` and `expiresInSeconds`. The page reads "a code is already waiting — we didn't send a new one" rather than "we sent a code", the resend gate unlocks when the server says it can rather than after a flat 60s, and the stated validity comes from the server's own figure.
- **Added**: **Three Super Admin credentials.** Emailed one-time code (6 digits, 10 minutes, 3 attempts, one live at a time); authenticator app (30-second TOTP, one step of clock drift tolerated, a code never accepted twice even inside its own window); single-use backup code (case, spacing and dash ignored, `backupCodesRemaining` surfaced after use). The authenticator link on the email step bypasses the lookup entirely — the lookup sends mail on the Super Admin path, and the authenticator exists precisely for when mail is down, so routing the escape hatch through it would couple the one path that survives an outage to the thing that is broken.
- **Removed**: **Password rotation, entirely.** The hook, the API module, the "Weekly Reset Key" dialog on the login page and the rotation card on the security page. The scheme emailed a plaintext password on a schedule and accepted a reset key derived from `JWT_SECRET` on a public endpoint — anyone who had ever seen that secret could compute the key indefinitely. There is now no password on the account to rotate, leak or mail.
- **Changed**: **`/dashboard/security` is authenticator management.** Enrol (QR rendered client-side via `react-qr-code`, plus the base32 key for manual entry), confirm with a live code, and receive ten backup codes shown exactly once — only their hashes are stored. Regenerating the set and removing the authenticator both require a *current* code, so a stolen session alone cannot strip or replace the second factor. The removal dialog says plainly that it makes the emailed code the only way in. A sessions card explains the one-session rule and offers Sign Out Everywhere.
- **Added**: **A session model** (`lib/auth/session.ts`). Sessions expire after an hour of *inactivity*, not an hour after sign-in, and every authenticated request pushes the deadline back. The cookie now slides with it — re-stamped on each successful response, throttled to once a minute to mirror the server's own write throttle, with a two-minute grace for the server's up-to-1h59s effective window. Without this the fixed one-hour cookie from 1.4.0 would have signed out an admin working continuously, on the hour, mid-task.
- **Added**: **The 401 contract.** Every authenticated failure carries a `reason` — `SESSION_SUPERSEDED`, `SESSION_REVOKED`, `SESSION_EXPIRED`, `NO_TOKEN`, `INVALID_TOKEN`, `LEGACY_TOKEN`. The API client stashes it across the full-page redirect and `SessionNotice` explains it on the login screen, once. `SESSION_SUPERSEDED` is styled as a warning with the server's own message: it is the difference between "something went wrong" and "this account signed in on another device", and it is how an admin notices a sign-in they did not make. The notice reads through `useSyncExternalStore` so the server and client renders agree without a second pass.
- **Fixed**: **Sign-in routes are exempt from the global 401 redirect.** A 401 from `/otp/verify` means "wrong code" and belongs to the form. Bouncing to `/login` would have wiped a half-finished flow and replaced a precise message with a generic one.
- **Changed**: **Logout is a real request.** `POST /admin/auth/logout` revokes the session immediately; `?all=true` ends every session for the account. 1.4.0 removed the logout call because the route did not exist and the token was stateless — both are no longer true. Local teardown still runs on `onSettled`, so a failed call cannot leave the admin holding a token they meant to drop.
- **Changed**: The profile drawer's Security tab branches on account type. The Super Administrator sees a "Sign-in Method" panel pointing at the authenticator instead of a change-password form aimed at a credential that no longer exists.
- **Added**: `reason` on `ApiErrorBody`. The v6 contract sends the same value in `code` and `reason` for one release and converges on `reason`; the client branches on it where it matters.
- **Changed**: Version reconciled again — `package.json` and the drawer footer had stayed at 1.6.0 while this file reached 1.6.2. All three now read 1.7.0.
- **Note**: The 1.2.2 entry below describes the rotation scheme this release deletes, and 1.4.0's "Removed: the admin logout API call" describes a route that now exists. Both were accurate when written and are left as they stand.

### [1.6.2] - 2026-08-26 - API Client Relocated Out of Vercel's Function Namespace

Deployments had begun failing at the "Deploying outputs..." step with *"No more
than 12 Serverless Functions can be added to a Deployment on the Hobby plan."*
The build itself always succeeded — nothing was wrong with the code.

- **Fixed**: **The API client directory was being deployed as backend endpoints.** Vercel's zero-config detection treats any root-level `/api` directory as a source of Serverless Functions, independently of the Next.js framework preset, and turns every non-underscore-prefixed file inside it into one. That counted 16 functions — the 15 client modules plus `api/carriers/constants.ts`, a plain constants file — against a ceiling of 12, before Next.js's own output was considered. None of them are backend code: `api/index.ts` is a browser-side Axios instance that reads a cookie via `js-cookie` and redirects with `window.location`, and the project has no route handlers at all. The directory moved to `lib/api/`, alongside the cross-cutting code it belongs with (`lib/api-error.ts`, `lib/rbac.ts`, `lib/shipment-status.ts`).
- **Changed**: All 17 consumer imports repointed from `@/api/…` to `@/lib/api/…` across 14 hooks, 2 pages and `carrier-detail-sheet.tsx`. Relative imports inside the tree were untouched — they moved together and stayed correct. No configuration changed: the `@/*` → `./*` alias already resolves the new path, and `vercel.json` carries no `builds` or `functions` block.
- **Note**: Nothing was consolidated into a single shared function, which was the other obvious route out of the limit. There were no functions to consolidate, and a barrel export over every domain's client would have defeated tree-shaking to solve a problem that did not exist. Purely a relocation — no runtime behaviour changed.
- **Note**: Earlier entries in this file refer to these modules by their original `api/…` paths. Those readings were accurate when written and are left as they stand.

### [1.6.1] - 2026-08-26 - Next.js 16 Proxy Migration

- **Changed**: Migrated deprecated `middleware.ts` file convention to `proxy.ts` with exported `proxy()` function as required by Next.js 16.

### [1.6.0] - 2026-08-11 - Permission Enforcement & Reversible Moderation

- **Added**: `<Can>` — one wrapper for gating any control on permissions, with hide and disable modes. Disable is the default choice for destructive actions: staff see the capability exists and can ask for access, rather than concluding the feature is missing.
- **Changed**: `usePermissions` now mirrors the server's `RbacService` exactly — granting on the `*` wildcard, an exact match, or a `<resource>:*` wildcard. Previously only exact matches were understood, so a role holding `shipment:*` would have been shown nothing.
- **Fixed**: **Super Admin was identified by role name.** Renaming the role would have revoked super-admin access and simultaneously unlocked the staff rows that the same comparison protected. Identity now comes from the `*` wildcard, with the name kept only as a fallback for a session whose permissions failed to load.
- **Fixed**: **Permissions are parsed defensively.** `Role.permissions` is a `Json` column, so nothing guarantees its shape. A role stored as a stringified array would have made `.includes()` do substring matching and silently grant permissions never assigned.
- **Fixed**: **Two routes were guarded too permissively.** The server chains two `requirePermission` calls on shipments (`user:read` + `shipment:read`) and leads (`user:read` + `leads:read`); the guard checked only one, letting an admin open a page whose every request then 403s. Guard entries now accept multiple permissions.
- **Fixed**: Route matching picks the longest match rather than the first, so the new `/dashboard` root guard cannot shadow more specific entries depending on key order.
- **Fixed**: `/dashboard/settings` is gated on `staff:write` — the server gates even the GET on a write permission — and the dead `email:read` entry pointing at it was removed.
- **Added**: **Un-ban.** Banning was irreversible from the UI: `BanUserPayload` was typed to the literal `"BANNED"`, so no shape could express restoring an account. The payload now covers the server's full range, and a banned user gets a Restore Access action that clears the ban type alongside the status.
- **Added**: The `inquiries:read` / `inquiries:write` group, absent from the permission catalog.

### [1.5.0] - 2026-08-10 - Hub Routing & Multi-Leg Operations

Hub routing can now be enabled safely. Before this, turning it on would have
stranded every hub-routed parcel at the sorting centre, because nothing in the
dashboard could confirm arrival.

- **Added**: **Hub & Routing page** (`/dashboard/hub`). Master routing switch, compete-best-price switch, and full sorting-centre CRUD. The current mode is rendered from the server's own `routingMode` sentence rather than re-derived, so the two cannot drift.
- **Added**: **Honest no-op reporting on both toggles.** Enabling hub routing with no centre configured, or flipping compete while routing is off, are accepted by the API but change nothing. Both responses carry `effective` and a `warning`; the UI raises the warning and snaps the switch back instead of showing a success it did not earn.
- **Added**: **Environment-fallback banner.** When the active hub resolves from deploy-time configuration rather than the database, the page says so — activating any centre replaces it.
- **Added**: **Multi-Leg Ops queue** (`/dashboard/multi-leg`). Lists hub-routed shipments waiting on a person, oldest first. Confirm hub arrival and create leg 2, both driven by the server's `canConfirmArrival`/`canCreateLegTwo` flags so the state rules live in one place.
- **Added**: **Leg-2 re-pricing decision.** When leg 2's live rate exceeds the quoted price by more than 10% the server refuses with a 409 carrying both figures. That is a decision, not a failure: the dialog shows what the customer paid, what it costs now, and the shortfall MLS absorbs, and proceeding is explicit.
- **Added**: **Centre-printed label warning.** Leg 2's label is flagged as never to be sent to the customer — they already hold leg 1's, and a parcel with two barcodes fails physically.
- **Added**: Central shipment status model (`lib/shipment-status.ts`). The enum grew from 7 to 15 values; the override modal offered only 7, so no fulfillment or multi-leg state could be set by hand. Multi-leg states are hidden for single-leg shipments to avoid stranding them in a state the ops queue filters out.
- **Added**: Status filter on the shipments list — the API has always supported it and the type declared it, but no control ever set it.
- **Added**: `api/_shared/envelope.ts` — normalises the API's four response envelopes and two pagination styles behind one shape.
- **Fixed**: Carrier credentials no longer reach the client. The multi-leg detail endpoint spreads the full carrier row including `apiKey`/`apiSecret`; the API layer strips them before they can land in component state.
- **Fixed**: Three divergent copies of `getPaymentVariant`, none of which knew about `REFUNDED`, consolidated into one.
- **Changed**: Sidebar grouped into Operations / Growth / Configuration / System. Ten flat entries had stopped being scannable, and more are coming. Locked entries stay visible with a tooltip naming the permission they need, so staff can ask for access rather than assume a feature is missing.
- **Fixed**: The Security entry guarded on `system:security`, a permission absent from the server's catalog. It could never be granted, so it always evaluated false — correct behaviour by accident. Now an explicit Super Admin flag.

### [1.4.0] - 2026-08-09 - API Path Realignment & Broken Flow Repairs

**Breaking (deployment):** `NEXT_PUBLIC_API_URL` must now be `https://<host>/api`,
not `.../api/admin`. Every admin path carries its own `/admin` prefix.

- **Fixed**: **API paths were half-prefixed.** Some calls included `/admin` and most did not, so one set was always wrong. All 40+ paths now resolve consistently against a single base. Bulk delete, force delete and cascade delete were among those returning 404.
- **Fixed**: **Two pages crashed on load.** `users/[id]/shipments` and `users/[id]/estimates` called `useMemo` after early returns, throwing "Rendered more hooks than during the previous render" the moment the user query resolved. Both hooks hoisted above the guards.
- **Fixed**: **"Create & Bypass Payment" never bypassed anything.** The handler ignored its own `bypass` argument, so the shipment was created and left unpaid behind a success toast. It now chains the bypass call and collects the required payment reference instead of confirming blindly.
- **Fixed**: **Create Shipment wizard could not fetch rates.** It posted to `/shipping/estimates`, which does not exist. Repointed at `/shipments/get-shipping-quote`, and the request now sends the canonical address shape (`streetLines[]`, `stateOrProvinceCode`) and a `packages` array rather than a flat address and a singular `package`.
- **Fixed**: **EUR rates booked as PLN.** The proxy payload omitted `currency`, which the server defaults to PLN while calculating commission — roughly a 4x undercharge on EUR routes. It now sends `currency`, `actualPrice`, `carrierSlug` (not a display name) and `estimateId`.
- **Fixed**: **Rate list rendered blank prices.** `ShippingRate` declared `price`/`estimatedDays`; the API returns `carrierPrice`/`actualPrice`/`deliveryDescription`. Types corrected and carrier errors are now surfaced.
- **Fixed**: **Session cookie outlived its token 168x.** Admin tokens expire after one hour; the cookie was set for seven days, so the middleware admitted admins to a dead session that 401'd on every request. Cookie lifetime now matches the token, with `sameSite=strict` and `secure` over HTTPS.
- **Fixed**: **ESLint could not run at all.** `zod` was pinned at `3.24.1`, below the `^3.25.0 || ^4.0.0` range `eslint-plugin-react-hooks@7` requires via `zod-validation-error`. Bumped to `^3.25.76`, which ships the `zod/v4` subpaths while keeping the v3 classic API `@hookform/resolvers@3` depends on. This is why the hooks-order crashes shipped unnoticed.
- **Fixed**: Pagination on the user sub-pages advanced past the last page — it inferred "has more" from row count instead of `pagination.totalPages`.
- **Added**: `lib/api-error.ts` and `types/api.ts` — one place to read the API's `{ error, code, details }` envelope, including structured `details` objects. Replaces 28 hand-rolled `catch (error: any)` chains.
- **Added**: `residential` toggle on wizard addresses. Carriers price residential delivery differently and the field is required by the schema.
- **Removed**: The admin logout API call. No `/admin/auth/logout` route exists — the 404 was invisible because the mutation used `onSettled`. Session teardown is client-side, which is all a stateless token allows.
- **Changed**: Reconciled version drift — `package.json`, the changelog and the profile drawer footer had disagreed since 0.5.1.

### [1.3.0] - 2026-03-09 - Add Commission Thresholds and Admin Profile

- Added: Global commission safety net thresholds (PLN and EUR with manual override options).
- Added: Carrier-level fallback commission thresholds.
- Added: Route-specific commission threshold safety nets (Local, Export, Import, International).
- Added: User profile side drawer for quick profile access.
- Added: Ability for admins to update their passwords from the profile drawer.
- Added: Activity logger display inside the profile drawer with collapsible JSON details viewer.
- Changed: Updated global Axios response interceptor to map backend JSON error messages (`.details`, `.error`) directly to UI toast notifications.
- Fixed: Resolved invalid date formatting crash in Activity Logs and improved time display to be fully explicit.

### [1.2.2] - 2026-02-24 - Super Admin Password Rotation & Security Overhaul

- **Added**: **Manual Password Rotation**: Super Admins can now manually trigger a full 16-character password rotate using their **Weekly Reset Key**.
- **Added**: **Emergency Recovery (Login Page)**: Integrated a public-facing rotation trigger on the login page for cases where rotation emails are missing or access is lost.
- **Added**: **Security Dashboard**: New dedicated `/dashboard/security` page for system-level security controls.
- **Added**: **High-Friction Confirmation**: Automated rotation triggers are guarded by `ConfirmDialog` to prevent accidental credential invalidation.
- **Added**: **RBAC Visibility**: The Security module is dynamically hidden from non-Super Admin staff in the sidebar and protected via layout guards.
- **Improved**: Login page accessibility with specialized recovery paths for administrative personnel.

### [1.2.1] - 2026-02-24 - Code Quality & Component Consolidation

- **Changed**: **Unified Confirmation System**: Merged `DeleteResourceDialog` into an enhanced `ConfirmDialog`. The new unified component now supports loading states, optional "Force Delete" toggles, and resource-specific warnings.
- **Changed**: **Refactored Deletion Flow**: Standardized deletion confirmations across Carriers, Roles, Users, and Shipments to use the enhanced `ConfirmDialog`.
- **Changed**: **Simplified User Data Fetching**: Removed redundant `getUserByCode` API and `useUserByCode` hook. The User Detail page now leverages the generic `useUsers` list hook with specific search filters for better code reuse and consistency.
- **Removed**: `components/admin/delete-resource-dialog.tsx` (consolidated into `ConfirmDialog`).
- **Improved**: Logic in `ConfirmDialog` to prevent accidental double-submits by disabling form controls and adding a loader during asynchronous operations.

### [1.2.0] - 2026-02-24 - Dynamic Carrier Management & Health Monitoring

- **Added**: **Programmable Carrier Slugs**: Migrated from static `.env` (`ACTIVE_CARRIERS`) to database-driven adapter routing.
- **Added**: **Custom Slug Creation**: Administrators can now create new lowercased slugs directly from the UI for future integrations.
- **Added**: **Carrier Name Validation**: Custom slugs must now include the carrier's name to ensure descriptive and unique identifiers.
- **Added**: **Slug Selector**: Integrated a unified dropdown in carrier configuration for FedEx, DHL, and InPost adapters, with a fallback for custom entries.
- **Added**: **System Health Monitoring**: New real-time warning banners on the Carriers page for inactive or misconfigured shipping providers.
- **Added**: **Validation Logic**: Enforced slug selection for all carrier creations and updates to ensure integration reliability.
- **Changed**: Enhanced the Carriers table with a "Programmatic Slug" column for immediate visibility.
- **Changed**: Improved **Custom Slug Normalization**: Slugs are automatically lowercased and kebab-cased in real-time.
- **Changed**: Updated **Comprehensive Admin Guide** with instructions for dynamic carrier configuration and slug mapping.
- **Fixed**: **Custom Slug Input Bug**: Refactored state management with an explicit `isCustom` flag to prevent the input field from vanishing when cleared.

### [1.1.0] - 2026-02-24 - Admin Profile & Dynamic Documentation System

- **Added**: Integrated **Admin Profile & Help Drawer** for quick access to personal details and system guides.
- **Added**: **Dynamic Documentation Viewer** (`DocsViewer`) providing contextual, permission-aware tutorials.
- **Added**: **RBAC-Driven Visibility**: Documentation sections (Shipments, Users, Staff, etc.) automatically hide if the user lacks the required system permissions.
- **Added**: **Comprehensive Admin Guide**: In-depth tutorials for Dashboard modules, plus step-by-step instructions for Role creation and Staff management.
- **Added**: New UI component: `Accordion` (based on Radix UI) for a structured documentation experience.
- **Changed**: Updated `AdminTopbar` with a "Help & System Guide" trigger in the profile dropdown.

### [1.0.0] - 2026-02-23 - Staff Role Management & Permissions UI (RBAC)

- **Added**: Comprehensive Role-Based Access Control (RBAC) Management UI.
- **Added**: `PermissionSelector` component for grouped, user-friendly permission selection with descriptions.
- **Added**: `StaffTable` enhancement: **Inline Custom Role Creation**. Admins can now define permissions for a new role while adding a staff member.
- **Added**: `RolesTable` full CRUD: Create, Edit, and Delete system roles with real-time permission mapping.
- **Added**: **Frontend Enforcement**:
  - `AdminSidebar` now grays out and locks unauthorized modules based on user permissions.
  - `PermissionGuard` layout wrapper protects against direct URL access to restricted pages.
  - Dedicated **Access Denied** redirection page (`/dashboard/denied`).
- **Added**: Optional **Email Notifications** toggle when assigning or changing staff roles.
- **Added**: New hooks: `usePermissions` (global access check), `useAvailablePermissions`, `useUpdateRole`, and `useDeleteRole`.
- **Changed**: Simplified Staff & Role navigation under a unified responsive management interface.
- **Fixed**: Role deletion protection to prevent breaking active staff accounts.
- **Fixed**: Synced `types/staff.ts` and `api/staff/index.ts` with updated RBAC backend endpoints.

### [0.9.0] - 2026-02-18 - Carrier & Commission Management

- Added: Full Carrier Management system (CRUD) at `/dashboard/carriers`.
- Added: Commission Management with 4-stage rules (Local, Export, Import, International) and CL02 logic.
- Added: Enhanced deletion endpoints (Cascade/Force Delete) for Users and Shipments.
- Added: Delete Shipment functionality in Shipment Detail Sheet.
- Changed: Dashboard stats now reflect backend fields (`leads`, `activeShipments`).
- Fixed: Sidebar navigation highlight for nested routes.

### [0.8.0] - 2026-02-17 - Dashboard Stats & LeadsOperations Optimization

- Added: Premium Revenue card styling with multi-currency line-item display and high-contrast visuals.
- Added: Uniform heights for all dashboard stat cards (`h-[140px]`) with glassmorphism hover effects.
- Added: **Rows Per Page Selector** (10, 20, 30, 50) for all management tables (Users, Shipments, Leads).
- Added: **Localized Currency Symbols** (zł, €, $) for all prices across the dashboard using a new `formatCurrency` utility.
- Added: **Enhanced Conversion Tracking**:
  - Real-time shipment correlation: The leads list now cross-references active shipments to accurately show "Shipment Created."
  - Visual overhaul: Non-converted leads now use a vibrant **Purple/Accent** theme with a **Zap (⚡)** icon to highlight them as open opportunities.
- Added: Delete functionality for Marketing Leads, Shipments, and Users with mandatory `ConfirmDialog` guards.
- Added: Standardized user identification: `Name (User Code)` for authenticated users and explicit `GUEST` badge for guest records.
- Added: Copy icons and buttons for User Codes, Guest Emails, and Tracking Numbers across all tables and detail sheets.
- Added: Dedicated "Guest Contact" section in estimate details with one-click copy for email and phone.
- Changed: Widened Name/Customer columns across all tables to `240px`-`360px` for better readability.
- Changed: Global 12-hour time formatting (`h:mm a`) support in `utils/format-date.ts`.
- Removed: Legacy "Export to CSV" buttons from all pages (pending new background export endpoint).
- Fixed: Standardized table cell formatting with extra-bold names and consistent price colors.

### [0.7.1] - 2026-02-16 - Branding, Font System & Login Content Refinement

- Changed: Switched application logo from `favicon.svg` to the official `logo-landscape.svg` on the login page.
- Changed: Overhauled font system to use local **Satoshi** (primary) and **Work Sans** (secondary) fonts.
- Changed: Removed `next/font/google` and `next/font/local` dependencies to fix Turbopack build errors; switched to standard CSS `@font-face` declarations.
- Changed: Redesigned login page branding section with left-aligned content and updated typography.
- Changed: Updated login page description to include mandatory instruction regarding credential emails and restricted access.
- Changed: Toned down background animations to a minimal geometric grid with subtle light pulses.
- Removed: Default Next.js boilerplate assets (`next.svg`, `vercel.svg`, etc.) from the `public` directory.

### [0.7.0] - 2026-02-16 - Admin Login Redesign & Hot Toast Integration

- Added: Premium split-screen login page with dynamic background (Logistic/Security icons + grid)
- Added: Integrated `react-hot-toast` as the global notification system with brand-aligned styling
- Changed: Updated `useLogin` to provide immediate feedback via toasts
- Changed: Globalized `Toaster` in `Providers.tsx` for application-wide notifications
- Added: Success/Error toast feedback for Shipment updates, User bans/verifications, and Payments
- Removed: Legacy custom toast system (`components/ui/toast.tsx`)

### [0.6.0] - 2026-02-14 - Admin Dashboard Redesign & Colorful Stats

- Added: Colorful, high-contrast statistics grid with brand-aligned backgrounds (Blue, Yellow, Accent Dark/Light)
- Added: "Recent Activity" sections for Shipments, Marketing Leads, and User Signups with "View All" shortcuts
- Added: Subtle entrance animations and hover transitions using `framer-motion`
- Added: `totalLeads` and `recentSignupsCount` to `DashboardStats` type
- Changed: Dashboard now fetches real-time recent data using specific resource hooks
- Added: `date-fns` dependency for enhanced date formatting

### [0.5.1] - 2026-02-14 - Unified Shipment Status Override

- Changed: Rewrote `OverrideStatusModal` with full status list (CREATED → FAILED), descriptions, destructive action warnings, and notification toggle
- Added: `notify` field to `OverrideStatusPayload` type to match updated backend API
- Added: "Admin Actions" section in `ShipmentDetailSheet` with "Update Status" and "Mark as Paid" buttons
- Changed: Modals (status override, payment bypass) are now managed internally by the detail sheet instead of the parent page
- Changed: Cleaned up shipments page by removing legacy modal state and standalone modal rendering

### [0.5.0] - 2026-02-14 - Shipments & Estimates Dashboard Tabs Revamp

- Changed: Rewrote main Shipments page with modern UI, clickable rows, and `ShipmentDetailSheet` integration
- Changed: Rewrote main Marketing Leads page as "Shipping Estimates" with modern UI, clickable rows, and `EstimateDetailSheet` integration
- Added: Global search filters for user code, email, name, and guest ID across both tabs
- Added: Correlation logic to the global tabs (fetching matching data on-demand when a row is selected)
- Added: CSV export for shipping estimates with expanded fields (converted status, price, user details)
- Fixed: Standardized global API endpoints (`/leads` for estimates, response payload uses `data[]` wrapper)
- Fixed: Added missing `trackingSyncEnabled` and `carrier` fields to admin resource types

### [0.4.2] - 2026-02-14 - Estimate ↔ Shipment Correlation

- Added: `utils/estimate-shipment-correlation.ts` — matches estimates to shipments by address, serviceType, and chronological order
- Added: "Source Estimate" section in `ShipmentDetailSheet` — green card showing the estimate that originated the shipment
- Added: "Created Shipment" section in `EstimateDetailSheet` — green card with tracking #, carrier, price, payment status
- Added: Yellow warning in estimate sheet when `converted: true` but no matching shipment found in loaded data
- Added: "Selected" badge highlighting the rate the user actually chose when viewing a converted estimate
- Changed: Sub-pages now fetch the complementary data set (estimates on shipments page, shipments on estimates page) for correlation
- Changed: User details page computes correlation using `useMemo` and passes to detail sheets

### [0.4.1] - 2026-02-14 - Shipment & Estimate Detail Sheets + API Fix

- Fixed: API response types now match actual backend shape (`data[]` wrapper instead of `shipments[]`/`leads[]`)
- Added: `AdminShipment`, `AdminLead` and related types in `types/admin-user-resources.ts`
- Added: `ShipmentDetailSheet` — slide-out panel with full shipment details (addresses, package, pricing, label link)
- Added: `EstimateDetailSheet` — slide-out panel with full estimate details (locations, rates, conversion status, contact)
- Changed: Shipment and estimate table rows are now clickable on user details page and sub-pages
- Fixed: Correct field names used throughout (`shipmentStatus`, `carrier.name`, `pickupLocation`, `weight.value`, etc.)

### [0.4.0] - 2026-02-14 - User Details — Shipments & Estimates Enhancement

- Added: "Recent Shipments" card on user details page (top 5, with tracking #, status, carrier, date)
- Added: "Recent Estimates" card on user details page (top 5, with route, weight, conversion status, date)
- Added: `ConversionBadge` component — green "Shipment Created" or neutral "Shipping Estimate"
- Added: `UserInfoHeader` compact component for user sub-pages
- Added: "See All" Shipments sub-page at `/dashboard/users/[id]/shipments` (paginated table)
- Added: "See All" Estimates sub-page at `/dashboard/users/[id]/estimates` (paginated table with conversion badges)
- Added: `getUserShipments` API function and `useUserShipments` hook (`GET /shipments?userId=...`)
- Added: `getUserLeads` API function and `useUserLeads` hook (`GET /leads?userId=...`)
- Added: `UserShipmentFilter` and `UserLeadFilter` types for user-scoped queries
- Changed: `Lead` type now includes `converted` boolean field

### [0.3.0] - 2026-02-13 - UI Overhaul — Light Theme, Create Shipment, & Cleanup

- Changed: Entire app switched to light theme with brand colors (`--primary` → `#005db1`, `--secondary` → `#fef9ec`, `--accent` → `#f3f0ff`)
- Changed: Sidebar redesigned from dark (`#111827`) to white with brand-blue active states
- Changed: Removed `.dark` CSS block (app is light-only)
- Changed: Layout sidebar wrapper no longer uses `bg-gray-900`
- Changed: User detail page merged "Verification & Status" and "Profile Information" into a single 2-column "User Profile" card
- Changed: All native `confirm()` calls replaced with shadcn `ConfirmDialog` component
- Changed: "Create Proxy" renamed to "Create Shipment" everywhere
- Changed: `userCode` used instead of `id` for copy actions and navigation across all pages
- Changed: Create Shipment button on user detail page now passes `userCode` in URL
- Added: Reusable `ConfirmDialog` component (`components/ui/confirm-dialog.tsx`) built on shadcn AlertDialog
- Added: Multi-step Create Shipment flow: Select User → Addresses → Package → Get Rates → Confirm & Create
- Added: Searchable user list with auto-select from `?userCode=` query parameter
- Added: Shipping estimate types (`types/shipping-estimate.ts`), API (`api/shipping/index.ts`), and hook (`hooks/shipping/use-shipping.ts`)
- Added: Rate cards display with per-currency formatting
- Added: "Create & Bypass Payment" option on the confirm step

### [0.2.1] - 2026-02-13 - Stats, Dates & User Details Fixes

- Changed: Dashboard stats now correctly handle multi-currency `revenue` object (e.g., `{ EUR: 375.04, PLN: 2344.09 }`)
- Changed: Revenue card displays each currency on its own line instead of concatenating
- Changed: Dashboard shows `pendingPayments` and `inTransit` instead of the incorrect `totalRevenue` / `activeShipments`
- Changed: Dashboard grid updated to 5 columns for all stat cards
- Changed: Date formatting across the app now uses "12 Feb 2026" format (short month name) via `utils/format-date.ts`
- Changed: User detail page URL now uses `userCode` (e.g., `/dashboard/users/MLS-U-15O8B2W6`) instead of UUID
- Changed: `getUserById` replaced with `getUserByCode` (searches users list by userCode as workaround until dedicated endpoint exists)
- Changed: Removed "Status" and "Verified" columns from users table for cleaner layout
- Changed: Verification status now shown as `BadgeCheck` (green) / `BadgeX` (red) icons inline next to email
- Changed: Email verification on user detail page also uses `BadgeCheck` / `BadgeX` icons
- Added: `lastActiveAt` and `lastLoginAt` fields to User type
- Added: "Last Active" and "Last Login" columns on the users list page
- Added: "Last Login" field on the user detail page
- Added: `utils/format-date.ts` with `formatDate`, `formatDateTime`, and `formatRelativeTime` utilities
- Added: `utils/format-date.ts` with `formatDate`, `formatDateTime`, and `formatRelativeTime` utilities

- Added: Brand logo in sidebar (replaces placeholder circle)
- Added: Topbar profile dropdown showing admin initials, name, email, role badge
- Added: Red logout button in the profile dropdown
- Added: Dashboard stats API integration (`/dashboard/stats`) with PLN formatting
- Added: User details page at `/dashboard/users/[id]` with profile info and moderation actions
- Added: "View Details" option in users action dropdown
- Added: Clickable user names in the users table (navigates to detail page)
- Added: CopyButton on user emails, user codes, user IDs (users page and detail page)
- Added: CopyButton on tracking numbers and user emails (shipments page)
- Added: `WARNED` status filter option in users page
- Added: Page indicator in pagination controls
- Changed: `getMe` now correctly parses the direct API response (was trying to access `response.data.user`)
- Changed: `AuthResponse` type updated to match actual API (`admin` field instead of `user`)
- Changed: Dates formatted using `pl-PL` locale
- Fixed: CopyButton `cn` import path corrected to `@/lib/utils`

### [0.1.0] - 2026-02-13 - Initial Admin Panel Setup

- Added: Authentication module (login, logout, session management)
- Added: Admin layout with sidebar and topbar
- Added: Dashboard overview page
- Added: User management (list, search, filter, ban, verify)
- Added: Shipment management (list, proxy creation, payment bypass, status override)
- Added: Marketing leads management with CSV export
- Added: Middleware-based route protection
- Added: Axios interceptor for Bearer token and 401 handling
