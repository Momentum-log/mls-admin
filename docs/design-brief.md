# Design Brief: Momentum Logistics Service admin console

Prepared: 29 November 2026 (admin version 1.21.0)
Purpose: input for the design proposal and full redesign of the staff admin console (`mls-admin`).

This brief describes what the admin console is, who uses it, and everything it does. It deliberately says nothing about visual style or page layout; those are the designer's decisions. Where the owner has stated a requirement (for example how bulk email must work), it is recorded as a requirement, not as a layout.

It sits beside `docs/admin-design-map.md`, which lists every screen, state and modal. It is the counterpart of the customer-site brief in `../mls-client/docs/design-brief.md`. Key used in both documents:

- **Built**: in the code today.
- **Server-gated**: built on the client, appears only when the server sends the data.
- **Needs server**: specified here, not buildable until `mls-server` supports it.
- **Proposal**: a design idea, not agreed product behaviour.

Sources: the code under `app/`, `components/`, `lib/`, `types/`, `changelog.md` (to 1.21.0), `MEMORY.md`, `docs/ai/`, and the server contract `../mls-server/docs/admin.openapi.json`.

---

## 1. The product

**Momentum Logistics Service (MLS)** is a logistics company in Łódź, Poland. Customers book and pay for parcel shipments on the customer website (`mls-client`); couriers (DPD, FedEx, DHL) and Momentum's own Nigeria to EU service carry them. The **admin console** is the internal tool MLS staff use to run that business: watch shipments, prepare labels, move money, answer customers, and configure prices, VAT and carriers.

The console is a client-only web app (Next.js). All data and rules live on `mls-server`; the console shows them and sends staff decisions back. Nothing in the console changes a price or a payment on its own.

Key facts the design must carry:

- Money is in **PLN and EUR**. A price always shows with its currency. Some Momentum lanes are charged in one fixed currency.
- Carriers: **DPD, FedEx, DHL**, plus **Momentum Logistics** (its own service, no carrier system, always manual fulfilment).
- One sorting centre today (Łódź hub); the system supports more ("Hub and Routing").
- Customers have two account types: **Individual** and **Business** (business is approved by staff).
- Shipment status has **18 values**, listed in the design map, section 5.

## 2. Who uses the console

| Role | What they do | Access |
| --- | --- | --- |
| **Super Administrator** | Owns the system. Signs in with an emailed one-time code, an authenticator app, or a backup code (no password). Manages staff, roles, authenticators and sessions. Sees everything. | Wildcard (all permissions). Only role that can open Security. |
| **Operations staff** | Run the daily queues: shipments, labels to prepare, collections, multi-leg arrivals, cancellations, address and account-change requests. | Shipment, user and carrier permissions. |
| **Finance staff** | Invoices, refunds, manual payments, VAT review, commissions, Momentum rates. | Shipment read plus staff-level read/write on finance pages. |
| **Support and growth staff** | Customer messages, partner enquiries, marketing leads, users, and email to customers. | `user`, `leads`, `inquiries`, `email` permissions. |
| **Custom roles** | Any mix. The Super Administrator builds roles from a permission catalogue and assigns them to staff. | Per role. |

Design consequences:

- **Permissions shape every screen.** A control the user cannot use is shown disabled or hidden depending on context, and a locked sidebar entry stays visible with a lock and a "Requires <permission>" tooltip, so staff can ask for access instead of thinking the feature is missing. The server enforces; the console only communicates.
- One person often holds several of these jobs. Do not assume a single role per screen.
- Staff work all day in the tool: speed, density, keyboard flow and scannable status matter more than first-time delight.
- Desktop first. Phone use is occasional (checking a queue, answering a message) and must work, but heavy forms (prepare label, VAT matrix) may assume a larger screen.

## 3. Job families, in order of daily frequency

1. **Move shipments forward.** See what is waiting (labels to prepare, collections to hand over, multi-leg parcels arrived, cancellations to decide) and clear it.
2. **Handle money.** Record a payment by hand, mark an invoice paid, approve or reject a refund, retry a failed label, review VAT.
3. **Talk to customers.** Reply to contact-form cases, answer partner enquiries, email a customer from a shipment, send bulk emails (section 4.4).
4. **Look after customers.** Find a user, verify, ban or restore, approve a business upgrade or a return to individual, check billing details and addresses.
5. **Configure the business.** Carriers and their commission, Momentum's own rates, VAT matrix, exchange rates, hidden services, hub and routing, settings.
6. **Administer staff and security.** Staff, roles, activity log, authenticator, sessions.

## 4. What the console does

### 4.1 Sign-in and session (Built)
- Email-first: the staff member enters their email, the system decides the method: password for staff, emailed one-time code for the Super Administrator, with authenticator (TOTP) and backup-code alternatives.
- One session per admin, one-hour sliding idle timeout. A forced sign-out shows why on the login page (session expired, ended by another sign-in, password changed, ended for security).
- Staff with a temporary password (after a reset) see only the change-password form until they set a new one: 10 to 72 characters, upper, lower, number, symbol, changeable once every 30 days.
- Admin profile drawer (from the top bar): Profile, Security (change password), Activity (own actions), a documentation viewer and the app version.

### 4.2 Run the operation (Built)
- **Dashboard:** five totals (revenue per currency, users, shipments, marketing leads, active shipments), recent shipments, marketing leads, recent signups.
- **Shipments:** searchable and filterable list, detail sheet, history, manual status override (with location and a note the customer sees), Mark Completed, record a payment by hand (bank transfer, cash, on account, waived, with reference and notes), retry label, bulk delete, and a proxy "Create shipment" wizard on behalf of a user. The detail sheet also carries the VAT and price breakdown.
- **Labels to prepare:** paid shipments on manual-fulfilment carriers, oldest first, with how long each has waited. A sheet gives everything needed to book on the carrier's own site and a form to upload the label (PDF or link), carrier tracking number and link, pickup or drop-off details.
- **Collections:** Momentum's DHL first-mile pickups, with hub handoff (book a courier or use a service point), waive the collection fee, confirm arrival at the hub.
- **Multi-leg operations:** hub-routed shipments. Confirm a parcel arrived at the sorting centre, create leg 2 (with a re-pricing decision when the price moved).
- **Cancellations:** customer cancellation requests. Approve (a paid shipment opens a refund) or reject with a reason that is emailed.
- **Address requests** and **Account changes** (business upgrade or return to individual): approve or reject with a reason that is emailed. Address proof is not part of the product today.
- **Hub and Routing:** master switch, "compete on best price", sorting-centre list and sheet.

### 4.3 Money and tax (Built)
- **Invoices:** list, detail sheet, mark paid (method, reference, notes), CSV export, refund request.
- **Refunds:** gateway refund through Stripe or PayU, retry a failed refund, or approve and mark a manual payout.
- **VAT Rules:** a versioned 7 route by 4 client-type matrix with codes (23, 0, RC, NP, NP_REVIEW), invoice wording in Polish and English, transit lanes, a version history with compare and revert, and a simulator.
- **VAT Review:** orders accepted at 0% awaiting the accountant, and orders held because the tax registry could not be reached. Resolve with a required note.
- **Commissions:** global mode (Target uplift, Fixed markup, No commission), target percentage, minimum-commission safety net, per-carrier overrides and a calculator that asks the server.
- **Momentum Rates:** prices for Momentum's own Nigeria to EU service per direction, currency per route, reference rates, weight rules, preview.
- **Settings:** cards for the commission safety net, DHL collection fee and handoff, invoice payment window, payment reminders, exchange rates, hidden carrier services, hide slow options, VAT review alert recipients, billing requirements.

### 4.4 Customers and communication

**Built**
- **Users:** search, status filter, verify, ban and restore, delete; a user page with profile, saved billing details, recent shipments and estimates, and full per-user shipment and estimate lists.
- **Marketing leads:** shipping estimates made by guests or users (with a "converted to shipment" flag), searchable and filterable.
- **Partner enquiries:** freight enquiries (road, sea, air) with a status (Pending, Contacted, Resolved).
- **Messages:** contact-form messages handled as cases with four statuses (New, Read, Answered, Resolved). Opening a case marks it Read. Staff reply in a rich text editor; the reply is emailed in the Momentum design with the customer's message quoted and stays in the thread. Replies the customer sends by email are pasted in with "Log a customer reply", which puts the case back to New. A sidebar badge counts new cases.
- **Emails:** two tabs. **Templates**: database templates (name, subject, Handlebars HTML body, type Authentication, Service or Marketing); the server uses one only when it has no built-in email of the same name, and caches it until restart. **Send an email**: a one-off composer (below).

**The one-off email composer today.** One recipient only. Fields: "Start from" (three example messages: Generic outreach, Service update, Blank), To (a single email address), Sender name (defaults to "Momentum Logistics Services"), Subject, Preview line (the inbox preheader, up to 200 characters), Message (rich text with headings, lists, links and a button), and a live preview of the finished email in the Momentum layout. It can be opened pre-filled from a shipment ("Email customer": `/dashboard/emails?to=&subject=`). After sending, it keeps the message and clears the address so it can go to the next person. The server endpoint takes exactly one `to`.

**Required: send to many people (Needs server).** The owner wants the composer to send to many recipients, chosen in three ways that can be combined:

1. **By group.** Pick a category of users, for example: all users; users who signed up and have never shipped; users who shipped before but not recently; unverified accounts; business accounts; individual accounts; new this month; marketing leads and guest estimate emails; people who sent a contact message; partner-enquiry contacts. Banned users are excluded unless a person adds them deliberately.
2. **By hand, individually.** Search users and tick people one by one. Also paste or drop a list of email addresses; the console recognises each, flags malformed ones and ones that match no account, and removes duplicates.
3. **Everyone.** An "All users" choice that selects every eligible user in one action, so staff do not have to tick rows.

Behaviour the design must show:
- The audience is a visible set of "recipient chips" or an equivalent, with a running **count** ("1,284 people"), the ability to remove one, add a group, and exclude a group ("everyone except banned" or "except unverified").
- A way to **review the exact list** before sending, with a count per group and a warning when someone is in two groups (they receive one email).
- Merge fields (for example the recipient's first name in place of `[Name]`) so a bulk email is not impersonal. Which fields exist is open.
- A **test send** to the staff member's own address before the real send.
- A confirmation that states the number of recipients and that sending cannot be undone.
- **Send now** and, optionally, **schedule** (Proposal).
- Progress and outcome after sending: how many were accepted, how many failed and why, with a record kept (a **sent history** of who sent what to whom and when, linked from the Activity Log).
- Permission: `email:write`. Because a bulk send is more consequential than a single email, the design should make the larger action feel different (explicit count, confirmation), whatever permission model is chosen.
- Marketing consent and unsubscribe are not handled today (see section 8, open questions). The design should leave room for an unsubscribe line and for excluding people who opted out.

What the server can do today for this: the user list supports search and status filtering only; the single send endpoint takes one `to`. Groups such as "never shipped" and "inactive for N days", bulk delivery, history and merge fields are **Needs server**.

### 4.5 Configuration and administration (Built)
- **Carriers:** list with status, fulfilment mode and "Not configured" badges, a detail sheet with integration details, commissions and (DPD, Momentum) a Rate Card tab with CSV import and export, a "Fulfilment" dialog to switch Automatic or Manual for many carriers at once, and a global commission sheet.
- **Staff and Roles:** two tabs (Staff Members, Role Management). Invite and edit staff, suspend, reset password, assign roles, build roles from the permission catalogue, recent activity per person.
- **Activity Log:** who did what and when, across staff and customers, filterable by who and by kind.
- **Security (Super Administrator only):** authenticator setup, backup codes (shown once), remove authenticator, session list, sign out everywhere.

## 5. Rules the design must respect

- **Never leave a stuck screen.** Every queue has an empty state, a loading state and an error state that says whether the server is unreachable.
- **Destructive and irreversible actions always confirm** and say what happens ("Permanently delete", "The customer is emailed"), and say whether the customer is notified. Reason fields are required where the server requires them (VAT publish, VAT review resolve, waived payment).
- **State what the customer will see.** Several actions email the customer or change their tracking page (status override, label upload, reject cancellation, reply to a message). The control must say so before it is used.
- **Currency is never implied.** Every amount shows its currency; lists that mix PLN and EUR show each, not a silent sum.
- **Customer-facing names.** Carrier names are internal here, but the customer sees "Momentum" service names. The console must make that distinction clear where staff write customer-visible text.
- **Placeholders never show sample personal data.** Use "Full name", "Email address", never "John Doe".
- **Copy buttons** wherever staff paste into another system (tracking numbers, emails, user codes, addresses on the label sheet).
- **Badges for work waiting** on the sidebar: Messages (new), Labels to prepare, VAT Review (open). More queues may need the same (cancellations, collections, account changes).
- **Version and environment** visible in the profile drawer footer.

## 6. Navigation as it exists

Five groups in a left sidebar:

- **Operations:** Dashboard, Shipments, Labels to prepare, Collections, Multi-Leg Ops, Cancellations, Address Requests, Account Changes.
- **Finance:** Invoices, Refunds, VAT Rules, VAT Review, Commissions, Momentum Rates.
- **Growth:** Users, Marketing Leads, Partner Enquiries, Messages.
- **Configuration:** Carriers, Hub and Routing, Settings, Emails.
- **System:** Staff and Roles, Activity Log, Security.

A top bar holds the admin profile. The proposal may reorganise this (for example merge the three inbound-communication pages), but must keep every capability reachable.

## 7. Planned, not built (design so it can slot in later)

- **Bulk email to groups, selected users, pasted lists and all users** (section 4.4). Highest priority from the owner.
- Merge fields, scheduled send and a sent-history view.
- A shipment list filter for "0% VAT without proof".
- Address proof (explicitly not part of the product today; do not design for it).
- More offices as drop-off points (hub and sorting-centre list already supports more than one).
- Naira as a charge currency (listed in Momentum rates, disabled until a gateway exists).
- Polish for the console is not requested; it is English only.

## 8. Open questions for the owner

1. Which groups should the bulk email offer on day one (section 4.4 lists candidates)?
2. Marketing consent: do customers opt in to marketing email, and must every bulk email carry an unsubscribe link? Polish and EU rules apply.
3. Is there a maximum per send (provider limits), and should large sends run in the background with a progress view?
4. Should the Templates tab and the composer be one thing (pick a template, merge fields, send), or stay separate as today?
5. Should "never shipped" and "inactive for N days" be defined by the server (needs server work) or approximated?
6. Which queues deserve a sidebar badge beyond the three existing ones?
7. Does any role need a read-only mode that looks different from "locked"?
