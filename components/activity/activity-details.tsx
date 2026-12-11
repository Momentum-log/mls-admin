"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

export type ActionBadgeVariant =
  | "danger"
  | "success"
  | "violet"
  | "info"
  | "neutral"
  | "warning";

/**
 * Maps an audit action string (e.g. `CANCEL_SHIPMENT`, `APPROVE_REFUND`,
 * `UPDATE_GLOBAL_COMMISSION`, `LOGIN`) to a semantic pill tone matching
 * `ActivityLog.dc.html`.
 */
export function getActionBadgeVariant(action: string): ActionBadgeVariant {
  const upper = action.toUpperCase();
  if (
    /DELETE|CANCEL|BAN|SUSPEND|REJECT|DECLINE|REMOVE|REVOKE|FAIL|DISABLE/.test(
      upper,
    )
  ) {
    return "danger";
  }
  if (/APPROVE|ENABLE|REINSTATE|VERIFY|CONFIRM|CREATE|PAID|COMPLETE/.test(upper)) {
    return "success";
  }
  if (/SETTING|ROLE|PERMISSION|VAT|COMMISSION|RATE|CONFIG|UPDATE|EDIT/.test(upper)) {
    return "violet";
  }
  if (/LOGIN|LOGOUT|SIGN|AUTH|SESSION|TOTP|PASSWORD/.test(upper)) {
    return "neutral";
  }
  return "info";
}

/**
 * An audit entry's `details`, collapsed to one line until clicked. The
 * server stores whatever the action logged, sometimes as a JSON string.
 */
export function ActivityDetails({ details }: { details: unknown }) {
  const [open, setOpen] = useState(false);
  if (details == null || details === "") {
    return <span className="text-admin-muted">—</span>;
  }

  let value = details;
  if (typeof details === "string") {
    try {
      value = JSON.parse(details);
    } catch {
      value = details;
    }
  }
  const text =
    typeof value === "string" ? value : JSON.stringify(value, null, 2);

  return (
    <button
      type="button"
      onClick={() => setOpen((prev) => !prev)}
      aria-expanded={open}
      className="group inline-flex max-w-[380px] items-start gap-1.5 text-left font-mono text-xs text-admin-subtle transition-colors hover:text-admin-ink"
      title={open ? "Collapse details" : "Expand details"}
    >
      {open ? (
        <ChevronDown className="mt-0.5 size-3.5 shrink-0 text-admin-muted group-hover:text-brand-blue" />
      ) : (
        <ChevronRight className="mt-0.5 size-3.5 shrink-0 text-admin-muted group-hover:text-brand-blue" />
      )}
      {open ? (
        <pre className="w-full rounded-lg border border-admin-line bg-background p-2.5 text-[11px] leading-relaxed whitespace-pre-wrap break-all text-admin-strong">
          {text}
        </pre>
      ) : (
        <span className="line-clamp-1 break-all">
          {text.replace(/\s+/g, " ")}
        </span>
      )}
    </button>
  );
}

/** "UPDATE_GLOBAL_COMMISSION" → "Update global commission". */
export function formatAction(action: string): string {
  const words = action.replaceAll("_", " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
