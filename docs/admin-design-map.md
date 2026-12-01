# Admin Design Map: every screen of the MLS admin console

Prepared: 29 November 2026 (admin version 1.21.0)
Purpose: a complete map of every screen, feature, state and modal in the staff admin console (`/dashboard/*` and its sign-in), to be used with `docs/design-brief.md` as the brief for a design proposal.

Like the brief, this describes **what exists and what each screen must do**, not how it should look. Section 9 lists design opportunities, marked as proposals.

**Key:** **Built** = in the code today · **Server-gated** = appears only when the server sends it · **Needs server** = specified, not buildable until `mls-server` supports it · **Proposal** = a design idea, not agreed.

Sources: `app/dashboard/**`, `components/**`, `lib/shipment-status.ts`, `types/**`, `changelog.md` to 1.21.0, `MEMORY.md`, and the server contract `../mls-server/docs/admin.openapi.json`.

---

## 1. The console at a glance

| # | Screen | Route | Sidebar group | Permission to open | Purpose in one line |
| --- | --- | --- | --- | --- | --- |
| A1 | Sign in | `/login` | public | none | Email-first sign-in: password, emailed code, authenticator or backup code |
| 1 | Dashboard | `/dashboard` | Operations | `dashboard:read` | Totals and recent activity |
| 2 | Shipments | `/dashboard/shipments` | Operations | `user:read` + `shipment:read` | List, detail sheet, override, payment, delete |
| 2a | Create shipment | `/dashboard/shipments/new` | (from Shipments) | `user:read` + `shipment:read` (server also checks write) | Book a shipment on behalf of a user |
| 3 | Labels to prepare | `/dashboard/fulfilment` | Operations | `shipment:read` | Manual-fulfilment queue and label sheet |
| 4 | Collections | `/dashboard/collections` | Operations | `shipment:read` | Momentum DHL first-mile and hub handoff |
| 5 | Multi-Leg Ops | `/dashboard/multi-leg` | Operations | `shipment:read` | Confirm arrival at the centre, create leg 2 |
| 6 | Cancellations | `/dashboard/cancellations` | Operations | `shipment:read` | Approve or reject cancellation requests |
| 7 | Address Requests | `/dashboard/address-requests` | Operations | `user:read` | Review address verification requests |
| 8 | Account Changes | `/dashboard/business-upgrades` | Operations | `user:read` | Business upgrade and return-to-individual requests |
| 9 | Invoices | `/dashboard/invoices` | Finance | `shipment:read` | List, detail sheet, mark paid, CSV |
| 10 | Refunds | `/dashboard/refunds` | Finance | `shipment:read` | Refund queue: gateway, retry, manual payout |
| 11 | VAT Rules | `/dashboard/vat-rules` | Finance | `staff:read` | Matrix, history, simulator |
| 12 | VAT Review | `/dashboard/vat-reviews` | Finance | `staff:read` | Orders needing a VAT decision |
| 13 | Commissions | `/dashboard/commissions` | Finance | `staff:read` | Global and per-carrier commission, calculator |
| 14 | Momentum Rates | `/dashboard/momentum` | Finance | `staff:read` | Momentum's own Nigeria to EU prices |
| 15 | Users | `/dashboard/users` | Growth | `user:read` | List, moderate, verify, delete |
| 15a | User detail | `/dashboard/users/[id]` | (from Users) | `user:read` | Profile, billing details, recent shipments and estimates |
| 15b | User shipments / estimates | `/dashboard/users/[id]/shipments`, `/estimates` | (from User) | `user:read` | Full lists for one user |
| 16 | Marketing Leads | `/dashboard/leads` | Growth | `user:read` + `leads:read` | Shipping estimates and conversion |
| 17 | Partner Enquiries | `/dashboard/inquiries` | Growth | `inquiries:read` | Freight partnership enquiries |
| 18 | Messages | `/dashboard/messages` | Growth | `inquiries:read` | Contact-form cases with replies |
| 19 | Carriers | `/dashboard/carriers` | Configuration | `carrier:read` | Carrier list, sheet, rate card, fulfilment mode |
| 20 | Hub and Routing | `/dashboard/hub` | Configuration | `staff:read` | Hub switch, sorting centres |
| 21 | Settings | `/dashboard/settings` | Configuration | `dashboard:read` (cards check their own) | Business settings in cards |
| 22 | Emails | `/dashboard/emails` | Configuration | `email:read` | Templates and the composer |
| 23 | Staff and Roles | `/dashboard/staff` | System | `staff:read` | Staff members and role management |
| 24 | Activity Log | `/dashboard/activity-logs` | System | `staff:read` | Audit trail |
| 25 | Security | `/dashboard/security` | System | Super Administrator only | Authenticator, backup codes, sessions |
| 26 | Access denied | `/dashboard/denied` | (none) | none | Shown when a route is not permitted |

Twenty-six screens plus the admin profile drawer, about twenty sheets, drawers and dialogs (section 6).

---

## 2. The shell (every signed-in screen)

**Built**

- A left sidebar with the Momentum landscape logo and five groups (Operations, Finance, Growth, Configuration, System). A locked entry stays visible with a lock icon and a "Requires <permission>" tooltip. Active entry is highlighted. Three entries carry a count badge: Messages (new cases), Labels to prepare (shipments waiting), VAT Review (open reviews).
- A top bar with the admin profile. It opens the **profile drawer**: tabs Profile, Security (change password: rules, next allowed date), Activity (own recent actions), a documentation viewer, and the app version in the footer.
- Route guard: an unpermitted route goes to Access denied. Wrapped in a **forced password change** screen when the profile says the password is temporary.
- Session: one hour sliding idle. A 401 sends the user to `/login` with the reason shown.

**Not present today (design inputs):** no global search, no notification centre, no breadcrumbs, no dark mode, no keyboard shortcut layer, no language switch (English only). Mobile navigation is not specified.

---

## 3. Sign-in

### A1. Sign in (`/login`)
- Five steps on one screen: **email**, then one of **password** (staff), **emailed code** (Super Administrator), **authenticator code**, **backup code**. The user can go back to change the address; each step clears credentials.
- States: looking up, throttled lookup message, wrong password, wrong code, code resent, expired session notice, ended session, password changed, security reason, account suspended.
- A Super Administrator authenticator link bypasses the email lookup on purpose.

---

## 4. Screens in detail

### 1. Dashboard
**Job:** answer "what is happening today?" and send staff to the right queue.
**Built:** title "Dashboard Overview"; five stat cards (Revenue, one line per currency; Total Users; Total Shipments; Marketing Leads, labelled "active shipping estimates"; Active Shipments); cards for Recent Shipments, Marketing Leads, Recent Signups, each with "View all". Animated entry.
**Gaps (Proposal):** no "needs attention" strip even though the sidebar already counts waiting work; no date range; revenue has no period.

### 2. Shipments
**Built**
- Title, "Create shipment" button, search ("tracking, user name, email, or code"), status filter (All plus the 18 statuses), a table: select checkbox, Tracking #, User / Customer, Route, Status, Payment, Date, row actions. Pagination with page size 10, 20, 30, 50. Selecting rows enables **bulk delete** (with an advanced "force" that bypasses safety checks).
- **Shipment detail sheet:** header with status and a "Hub-routed" badge, history, packages and addresses, **Manual Override** (status picker with per-status descriptions, optional location, optional note for the customer, "carrier tracking sync" and "notify user" switches), **Mark Completed**, **Record a payment** (bank transfer, cash, on account, waived; reference; notes, required when waived), **Retry label** (for a paid shipment with no label), **Delete**, **Email customer** (opens the composer pre-filled), **VAT and price breakdown** (client type, route, VAT code and matrix version, tax-ID check, quote exchange rate, admin-only carrier cost and margin), carrier tracking link.
- Deep link `?shipment=<id>` opens the sheet.
- States: loading, empty, error, status unknown ("the server may be ahead of this build").

### 2a. Create shipment
**Built:** a stepped wizard for staff: Select User (search), Pickup address, Dropoff address, Package details (weight and dimensions; kg or lb; cm or in), Select Rate (sends `currency`, `actualPrice`, `carrierSlug`, `estimateId`), Confirm. "Create and bypass" records a payment with method and reference at the same time.

### 3. Labels to prepare
**Built:** a queue of paid shipments on manual-fulfilment carriers, oldest first, with a "Waiting" duration; columns Tracking #, Carrier, Customer, Route, Handover (pickup or drop-off choice), Paid, Action. Business hours customers are told are held here.
**Prepare label sheet:** read-only booking data with copy buttons (sender, recipient, packages, customs, customer account, price paid, carrier cost); form: label as PDF (up to 5 MB) or https link, carrier tracking number, optional tracking link, pickup (day, window, confirmation) or drop-off, service booked, internal notes. Saving emails the customer the label and turns tracking on. For Momentum shipments the form needs no carrier details ("Mark as booked and email the customer").

### 4. Collections
**Built:** Tracking #, Customer, Collect from, Status, Collection fee, Next step. Actions: **Hand over to DHL** (book a courier with date, ready-from, hub closes, note; or a service point code), "Is the parcel at the hub?", "Has the carrier got the parcel?", waive the collection fee.

### 5. Multi-Leg Ops
**Built:** Tracking #, Customer, Status, Legs, Action. **Confirm arrival**; **create leg 2** with a 409 re-pricing decision dialog (accept the new price or keep); warning when the centre printed the label; manual entry fallback.

### 6. Cancellations
**Built:** Shipment, Customer, Customer's reason, Requested, Action. **Approve** (a paid shipment opens a refund) or **Reject** with a reason that is emailed ("the shipment goes ahead").

### 7. Address Requests
**Built:** status filter (All, Pending, Approved, Rejected); table Request, User, Status, Submitted, Last update, Actions; a detail view with request snapshot, addresses, proof file, timeline and decision. (The customer product does not require address proof; these screens serve requests already raised.)

### 8. Account Changes
**Built:** Customer, Change (to business, or back to individual), Company / reason, NIP, Requested, Action. Approve or reject; reject emails the reason. Approving a return to individual explains what it clears. A switch "Allow business accounts to return to individual" (off by default).

### 9. Invoices
**Built:** Invoice #, Customer, Total, Issued, Status; filters Status and From date; CSV export. **Detail sheet:** invoice receipt, VAT code and note, for EUR invoices the NBP rate and VAT in PLN, **Mark as paid** (method, reference, notes; for a shipment's invoice it also creates the label), **Request a refund**.

### 10. Refunds
**Built:** Invoice, Amount, Reason, Requested, Status, Action. Gateway refund through Stripe or PayU, retry a failed refund, **Refund by hand instead**, **Mark paid out** with a transfer reference, **Reject** with a reason.

### 11. VAT Rules
**Built:** tabs **Matrix**, **History**, **Simulator**. Matrix: 7 routes by 4 client types, a VAT code per cell (23, 0, RC, NP, NP_REVIEW), optional "if via Poland" code, "accountant pending" marker, editable Polish and English invoice wording per code, transit-lane list. **Publish** needs a reason and lists every changed cell. History: all versions, compare with live, revert (as a new version). Simulator: pick from-country, to-country, client type, see the code, version and whether it differs from the built-in defaults. Needs `staff:write` to publish.

### 12. VAT Review
**Built:** tabs Open, Resolved, All; Order, Why, Client type, Route, VAT, Total, Action. **Resolve** with a required note; the customer's price never changes.

### 13. Commissions
**Built:** Global commission card (mode Target uplift, Fixed markup or No commission, with a worked example; target %; minimum-commission safety net), **Carrier overrides** table, **calculator** (carrier price net, currency PLN or EUR, from country, to country, business customer) that shows what checkout would charge.

### 14. Momentum Rates
**Built:** per-direction price per kg, minimum weight, flat fee under the minimum, standard days, optional express price and days; **Customer pays in** per route (EUR, PLN; naira disabled); reference rates; support WhatsApp number; weight rounding and dimensional weight; **preview** by weight; whether the Momentum carrier is active. A **Rate Card** tab lives on the Momentum carrier sheet (section 19).

### 15. Users, 15a User detail, 15b Per-user lists
**Built**
- **List:** search, status filter (All, Active, Flagged, Warned, Banned); columns Name (links to the user), Email (with a verified or unverified icon and copy button), User Code (copy), Joined, Last Login, Last Active, actions menu: View details, Copy user code, Manual verify, Ban or Restore access, Delete (each with a confirmation). Page size 10 to 50.
- **Detail:** header with name and status; **User Profile** card; **Billing details** card (saved billing address and last tax-ID check); **Recent Shipments** and **Recent Shipping Estimates** cards with links to the full lists (`/shipments`, `/estimates`), the estimate sheet shows Guest and Selected.
- **No bulk selection, no export, no segment filters** (for example "never shipped") exist today. The user list API filters by search and status only. This is the base the bulk email audience picker (section 7, screen 22) must build on.

### 16. Marketing Leads
**Built:** search ("email, phone, name, or guest ID"); Customer / Guest, Route, Weight, Best Price, Conversion (converted to a shipment or not), Date; estimate sheet; delete. Lead emails are a candidate audience for bulk email (Needs server for export of guest emails).

### 17. Partner Enquiries
**Built:** filters Status (Pending, Contacted, Resolved) and Freight type (Road, Sea, Air), search ("Name, company, email or phone"); Contact, Freight, What they need, Received, Status (inline change).

### 18. Messages
**Built:** the contact-form inbox as **cases**. Filter status (New, Read, Answered, Resolved) and search ("Name, email or subject"); table From, Subject, Received, Status (coloured). A detail panel with the conversation, **Mark read**, **Mark resolved**, **Reopen**, a rich-text **reply** (emailed in the Momentum design, case becomes Answered), and **Log a customer reply** (paste an emailed reply into the thread, case returns to New). Permission: `inquiries:read` to view, `inquiries:write` to reply.

### 19. Carriers
**Built:** table Carrier Name, Programmatic Slug, Status, Fulfilment (Automatic or Manual), Base URL, API Key (masked), Created, "Not configured" badge; **Fulfilment** dialog (set Automatic or Manual on one, several or all carriers; Momentum is always Manual); **Global commission** sheet; **Add carrier**. **Carrier sheet** tabs: Integration Details (name, slug list including DPD, DHL eCommerce, Momentum Logistics; base URL; API key and secret; active switch; delete), Commissions (percentage and flat commission, thresholds in PLN), Rate Card (DPD and Momentum: weight bands per lane and service; CSV import replaces the whole card, every bad line is listed; download or template).

### 20. Hub and Routing
**Built:** master switch, "Compete on best price", honest warnings where a setting has no effect, sorting-centre table (Code, Name, Location, Contact, Dwell, Status, Updated) and **centre sheet** (code, name, street lines, city, state, postal code, country code, contact name and phone, dwell days, active, delete).

### 21. Settings
**Built:** a stack of cards, each with its own permission: Commission safety net; DHL eCommerce (collection fee in PLN, hand parcels to DHL at the hub by: booking a courier or dropping at a service point); Invoice payment window (hours); Payment reminders (hours before expiry); Exchange rates (NBP automatic or manual rate, EUR buffer %, refresh now, recent rates, stale warning); Hidden carrier services (carrier plus service code); Hide slow options (older than N days, or name contains keyword); VAT review alerts (recipient list); Billing details (require billing before booking, registry status, address proof shown disabled).

### 22. Emails (templates and the composer)
**Built**
- Tabs **Templates** and **Send an email**.
- **Templates:** table Name (mono), Subject, Type (Authentication, Service, Marketing), Last edited, Edit. A note explains that built-in emails (sign-in codes, receipts, tracking updates) cannot be changed here and edits take effect after a server restart. **New template** dialog: name (lowercase letters, numbers, - and _), type, subject, HTML body (Handlebars).
- **Send an email (today, single recipient):** card with Start from (three examples), To (one address), Sender name, Subject, Preview line, rich-text Message, Send; second card with the live email preview (subject, preheader, branded body). Opens pre-filled from `?to=&subject=`. Disabled without `email:write`.

**Required redesign: multi-recipient composer (Needs server)**

The composer must take many recipients. Elements to design:

1. **Audience panel** (replaces the single To field), three ways in that combine:
   - **Groups**: a list of selectable segments with live counts. Candidates: All users; Signed up, never shipped; Shipped before, none recently; Unverified email; Business accounts; Individual accounts; New this month; Marketing leads (estimate emails); Contact-message senders; Partner-enquiry contacts. Banned users are excluded by default.
   - **Individuals**: search users and tick them; a selected-people list with remove; paste or drop a list of addresses (validated, duplicates merged, unmatched addresses flagged).
   - **Everyone**: one "All users" control that selects every eligible user, shown as a state ("All 3,412 users selected"), with the option to exclude a group.
2. **Recipient summary:** total count, per-source breakdown, de-duplicated; an expandable full list; warnings (invalid addresses, banned, unverified, people in two groups).
3. **Message:** same fields as today (sender name, subject, preview line, rich text) plus merge fields (Proposal) such as recipient first name, and the existing live preview, which should be able to show the email as a chosen recipient would see it.
4. **Send controls:** test send to the staff member's own address; a confirmation dialog stating the recipient count and that it cannot be undone; Send now; optionally Schedule (Proposal).
5. **After sending:** progress (accepted, failed, remaining) and a result with failure reasons; a **sent history** list (who sent, to what audience, count, subject, time) reachable from this tab and linked from the Activity Log.
6. **States:** no audience yet, audience too large, send in progress, partly failed, all failed (provider down), sent.
7. **Single-send entry points keep working:** "Email customer" on a shipment and `?to=` links should open the composer with that one person already in the audience.

Server work required: an endpoint that accepts an audience or a list of addresses, segment counts and member listing (the user list currently filters by search and status only), asynchronous delivery with progress, per-recipient results, and a history record. Merge fields and unsubscribe handling also need the server.

### 23. Staff and Roles
**Built:** tabs **Staff Members** and **Role Management**. Staff: table, **Add Staff**, **Suspend** or reactivate, **Reset Password** (emails a temporary password and signs the person out everywhere; shows a "Temporary password" badge until replaced), detail sheet with Profile Details, Recent Activity, Identity, Access and Status, Granted Permissions. Roles: **Create Role**, **Edit Role**, **Delete Role**, a grouped permission selector.

### 24. Activity Log
**Built:** filters Staff and customers, Staff only, Customers only, Any staff member; table When, Who, Action, Details; activity detail view.

### 25. Security (Super Administrator only)
**Built:** Authenticator app (set up with QR, confirm code, remove with a current code, regenerate backup codes; codes shown once), Sessions (this session, other sessions), Sign out everywhere.

### 26. Access denied
**Built:** shared view with the missing permission.

---

## 5. Shipment status, as staff see it

The console shows **18 statuses**. Each needs a label, a badge style, a plain "what is going on", and the actions staff can take.

| Status | Staff meaning | Typical staff action |
| --- | --- | --- |
| Created | Exists, payment not complete | Record a payment, delete |
| Paid | Payment confirmed, no label yet | Retry label, override |
| Label To Prepare | Paid on a manual carrier | Prepare label (queue 3) |
| Awaiting Fulfilment | Label ready, customer choosing pickup or drop-off | Override, email |
| Pickup Scheduled | Courier booked | Override |
| Awaiting Drop-off | Customer will drop the parcel off | Override |
| Awaiting Hub Confirmation | Waiting for the parcel to reach the centre | Confirm arrival (queue 5) |
| Leg 2 Pending | Arrival confirmed, leg 2 not created | Create leg 2 |
| Leg 2 Created | Second leg dispatched | Track |
| Awaiting MLS Collection | Momentum will collect | Collections (queue 4) |
| At Hub | At the sorting centre | Track |
| In Transit | On the way | Override, email |
| Delivered | Delivered to the recipient | Mark Completed |
| Completed | Finalised | none |
| Cancelled | Cancelled | none (refund via Refunds) |
| Failed | Failed in transit | Override, email |
| Payment Failed | Payment did not go through | Record a payment |
| Creation Failed | Carrier rejected the shipment | Retry label |

Multi-leg statuses only apply to hub-routed shipments. A cancellation request layers on top of any paid status (requested, approved, rejected). An unknown status shows "the server may be ahead of this build".

---

## 6. Modals, drawers and overlays

| Component | Opens from | Purpose |
| --- | --- | --- |
| Admin profile drawer | Top bar | Profile, change password, own activity, docs, version |
| Shipment detail sheet | Shipments, deep link | Everything about one shipment |
| Override status dialog | Shipment sheet | Set status, location, customer note, notify |
| Record a payment dialog | Shipment sheet, Create shipment | Method, reference, notes |
| Prepare label sheet | Labels to prepare, shipment sheet | Upload label and fulfilment details |
| Hub handoff dialog | Collections | Book courier or service point |
| Multi-leg sheet and re-price dialog | Multi-Leg Ops | Arrival, leg 2, price decision |
| Invoice detail sheet, mark-paid dialog | Invoices | Receipt, record payment, refund |
| Reason dialog | Reject actions, VAT, refunds | A required reason, emailed or recorded |
| Confirm dialog | Many | Destructive confirmation |
| Estimate detail sheet | Leads, user page | One estimate |
| Carrier sheet, fulfilment dialog, global commission sheet, rate card editor | Carriers | Integration, commission, fulfilment, prices |
| Sorting centre sheet | Hub and Routing | Create and edit a centre |
| Staff detail sheet, add staff, role editor | Staff and Roles | People and roles |
| Template dialog | Emails, Templates | Create or edit |
| Audience picker, recipient list, send confirmation, send result | Emails, Send an email | Bulk email (Needs server) |
| Verify user | Users | Manual verification |
| Toasts | Everywhere | Success, warning, error |

---

## 7. Cross-cutting rules the design must respect

- **Permission as a design state.** Four visible states: allowed, disabled with a reason, hidden, locked with a tooltip. The sidebar uses locked; buttons use disabled. Decide one consistent language.
- **Customer-visible consequences.** Every action that emails the customer or changes their tracking page says so beforehand.
- **Reasons are required** where the server requires them, and are labelled as emailed or internal.
- **Currency**: PLN and EUR together, never silently summed.
- **Pagination and search** are server-side (page sizes 10 to 50) on Shipments, Users, Leads, Enquiries, Messages. The Activity Log and some queues differ.
- **Counts of waiting work** exist as sidebar badges for three queues; the design should say what else counts.
- **Copy buttons** for identifiers and contact details.
- **English only**; dates through `formatDate`, `formatDateTime`, `formatRelativeTime`.
- **Secrets are never shown**: carrier keys are masked, backup codes appear once.

---

## 8. Planned and not built

| Feature | Where it lands |
| --- | --- |
| Bulk email: groups, individuals, pasted lists, all users, test send, history | Emails, Send an email; user list as an audience source (Needs server) |
| Merge fields, schedule send, unsubscribe handling | Composer (Needs server) |
| Shipment filter "0% VAT without proof" | Shipments |
| More sorting centres and offices | Hub and Routing |
| Naira charge currency | Momentum Rates |
| Polish for the console | Not requested |
| Global search, notification centre | Shell (Proposal) |

---

## 9. Design opportunities (Proposal, not agreed)

1. **A "needs attention" home:** turn the dashboard into the day's work list (labels waiting, cancellations, collections, VAT reviews, new messages, account changes), above the totals.
2. **One inbox for inbound:** Messages, Partner Enquiries and Account Changes are the same job (a customer asked, staff answer). A shared case pattern would reduce three screens to one family.
3. **Global search and command menu:** find a tracking number, user, invoice or case from anywhere.
4. **Customer-centred view:** from a user page, see shipments, invoices, messages and emails together, with an "Email this customer" action.
5. **Audience reuse:** the audience picker for bulk email is also what Users and Leads lack (segments, saved selections, export). Design it once as a reusable selection component.
6. **Shipment sheet hierarchy:** one "next step" block driven by status (section 5), with history, money, VAT and technical data below.
7. **Settings grouped by job** (Money, Carriers, Customers, VAT) instead of one long stack of cards.
8. **Consistent status language** across shipments, cases, refunds, invoices and requests (colour, wording, terminal states).
9. **Dense tables with saved filters** for the finance and shipment lists.

---

## 10. Open questions for the owner

1. Which groups should the bulk email offer first? The brief lists candidates (section 4.4 of `design-brief.md`).
2. Marketing consent and unsubscribe: required before bulk marketing email?
3. Per-send limits and background sending with progress?
4. One Templates plus Composer flow, or two separate tools?
5. Should "never shipped" and "inactive for N days" be server-defined segments?
6. Which other queues get a sidebar badge?
7. Should Messages, Partner Enquiries and Account Changes become one inbox (section 9, item 2)?
8. Does any role need a read-only mode that differs from "locked"?
