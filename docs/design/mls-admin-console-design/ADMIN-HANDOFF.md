# Momentum Admin Console: design handoff

## What's in the zip
- `project/*.dc.html`: one file per screen (37 artboards). Plain HTML and CSS. Each file opens on its own.
- `project/admin.css`: **the only stylesheet you need to edit to restyle the console.**
- `project/ds/mls/`: the Momentum design system (tokens, components, Satoshi fonts). It is the same one the customer dashboard uses.
- `project/canvas.json`: the canvas layout (rows, notes).

## How to restyle without breaking things
Every admin class reads a design-system token, with a fallback value:

| Variable | Controls | Default |
| --- | --- | --- |
| `--a-brand` | Primary blue, input borders, active tab | `var(--brand-blue, #005db1)` |
| `--a-accent` | Yellow accent | brand yellow |
| `--a-row` | Table row and control height (density) | `44px` |
| `--a-radius` | Card and sheet corners | `var(--radius-lg, 16px)` |
| `--a-ink` / `--a-muted` | Text colours | — |
| `--a-line` / `--a-line-soft` | Borders and dividers | — |
| `--a-canvas` / `--a-tint` | Page background and selected row | — |

- For a denser console, set `--a-row: 36px`. To rebrand, change the token in `ds/mls/tokens.css`, and every screen follows.
- Shared shell: `AdminSidebar.dc.html` (it takes a `role` prop: super / operations / finance / support, which shows the locked items) and `AdminTopbar.dc.html`. Edit each one once.
- Status badges come from `MLS.StatusBadge`. The canonical list of 18 statuses and their tones is on **Reference.dc.html**.

## Rules the screens follow (from the brief)
- **Permissions:** sidebar entries lock (lock icon plus "Requires <permission>"); buttons are disabled and show the reason; whole pages are never hidden.
- **Customer-visible actions:** every action that emails the customer or changes their tracking page says so *before* you confirm it. The blue "customer" note is used for this.
- **Reasons:** each required reason is labelled *Emailed to customer* or *Internal*.
- **Money:** PLN and EUR are never summed together. Identifiers have copy buttons. Personal data uses only `[Full name]`, `[email address]` and `[Company name]` placeholders.
- **Queues:** waiting work shows as sidebar badges. Empty and error states are designed, so there are no stuck screens.
- **Secrets:** carrier keys are masked. Backup codes are shown once.

## Proposals (not in the current app; decide before building)
- Settings grouped by job (Money, Carriers, Customers, VAT).
- Picking a template opens the composer (one flow instead of two).
- One status vocabulary across cancellations, refunds, invoices and requests (see Reference).
- Activity log CSV export.

## Needs server
- Bulk email composer: audience groups, exclusions, overlap review, merge fields, test send, schedule, progress, sent history, unsubscribe.
