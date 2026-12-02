---
doc: HANDOFF
purpose: "The baton: what is in flight right now and what the next agent must do first. IDLE when nothing is"
authority: canonical
hosts_rules: []
mirrors_rules: [RULE-DOC-005, RULE-GIT-001]
last_reviewed: "2026-12-01"
---

# Handoff — MLS Admin

**Status:** `IDLE` — MLS Admin Momentum redesign and Bulk Email (server + admin) are complete and verified; ready for owner migration deploy, review, and commit.

**Last session:** 2026-12-02 — Implemented Email Fixes and Bulk Send across `mls-server` (email diagnostics, plain-text extraction, template cache invalidation, server preview, inline images & attachments, `add_email_campaigns` migration, variable engine, 10-segment audience resolver, throttled campaign runner with circuit breaker & boot auto-resume, OpenAPI & tests) and `mls-admin` (wired Bulk Email UI shell, live segment counts, server preview with "Preview as", base64 attachments, and polled campaign history with cancel/resume; deleted `lib/email/message-layout.ts`).

**Next action for any agent:**
1. Owner applies `20261202120000_add_email_campaigns` in `mls-server` (`bunx prisma migrate deploy`), reviews, and commits both repos (and confirms SemVer bump).
2. Resume remaining launch blockers in [plans/active/PLAN-remaining-work.md](plans/active/PLAN-remaining-work.md).

---

## Template (use when work is in flight — replace everything above the rule)

```markdown
**Status:** `ACTIVE` | `BLOCKED — <reason from WORKFLOW.md §3.2>`
**Task:** <one line>
**Classification:** <class>
**Objective:** <what done looks like>
**Current branch (read-only; never create/switch):** <branch>
**Work completed:** <bullets, with file paths>
**Files changed:** <exact list, including docs>
**Verification so far:** <gates run, results; manual checks done>
**Remaining work:** <ordered>
**Known issues:** <anything discovered and not yet fixed — also add to NOTES.md>
**Open recorded items:** <NOTES IDs / tasks-file items still open from this work>
**Owner decisions needed:** <numbered>
**Next action:** <the very first thing the next agent does>
```

A new agent must be able to continue from this file alone. When the work completes, restore `IDLE` and remove stale instructions — do not leave a finished task looking active.
