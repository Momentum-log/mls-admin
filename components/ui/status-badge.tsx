import * as React from "react";
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  CreditCard,
  FileText,
  Inbox,
  Info,
  MapPin,
  Package,
  RotateCcw,
  Slash,
  Tag,
  Truck,
  XCircle,
} from "lucide-react";

import {
  getPaymentStatusTone,
  getShipmentStatusMeta,
  isKnownShipmentStatus,
  type StatusTone,
} from "@/lib/shipment-status";
import { cn } from "@/lib/utils";

export type StatusBadgeKind = "shipment" | "invoice" | "payment" | "flow";

export interface StatusBadgeProps extends React.ComponentProps<"span"> {
  /** Raw status code from the API (e.g. `IN_TRANSIT`, `PAID`, `REQUESTED`). */
  status?: string;
  /** Domain vocabulary used to resolve label, tone and icon. Defaults to `"shipment"`. */
  kind?: StatusBadgeKind;
  /** Explicit display label override. */
  label?: string;
  /** Explicit semantic tone override. */
  tone?: StatusTone;
  /** Compact size matching dense table rows (`MLS.StatusBadge` `small`). */
  small?: boolean;
  /**
   * Visual treatment:
   * - `"solid"` — solid fill with contrasting ink (canonical shipment/invoice badges).
   * - `"soft"` — tinted pill fill (canonical flow/request pills in `Reference.dc.html`).
   * Defaults to `"soft"` when `kind="flow"` and `"solid"` otherwise.
   */
  variant?: "solid" | "soft";
  /** Optional icon override. Pass `null` to omit the leading icon. */
  icon?: React.ReactNode;
}

const SOLID_TONE_CLASSES: Record<StatusTone, string> = {
  info: "bg-badge-info text-on-badge",
  success: "bg-badge-success text-on-badge",
  warning: "bg-badge-warning text-on-badge-warning",
  pending: "bg-badge-warning text-on-badge-warning",
  danger: "bg-badge-danger text-on-badge",
  neutral: "bg-badge-neutral text-on-badge",
  expired: "bg-badge-expired text-on-badge",
  paid: "bg-badge-paid text-on-badge",
};

const SOFT_TONE_CLASSES: Record<StatusTone, string> = {
  info: "bg-info-bg text-info-fg",
  success: "bg-success-bg text-success-fg",
  warning: "bg-warning-bg text-warning-fg",
  pending: "bg-warning-bg text-warning-fg",
  danger: "bg-danger-tint text-danger-fg",
  neutral: "bg-muted text-admin-strong",
  expired: "bg-danger-tint text-danger-fg",
  paid: "bg-success-bg text-success-fg",
};

type IconComponent = React.ComponentType<{ className?: string; strokeWidth?: number }>;

const SHIPMENT_ICONS: Record<string, IconComponent> = {
  CREATED: CreditCard,
  PAID: FileText,
  LABEL_PENDING: Tag,
  LABEL_TO_PREPARE: Tag,
  AWAITING_FULFILLMENT: Package,
  PICKUP_SCHEDULED: Calendar,
  AWAITING_DROPOFF: MapPin,
  AWAITING_HUB_CONFIRMATION: Truck,
  LEG2_PENDING: Clock,
  LEG2_CREATED: Truck,
  AWAITING_MLS_COLLECTION: Inbox,
  AT_HUB: Truck,
  IN_TRANSIT: Truck,
  DELIVERED: CheckCircle2,
  COMPLETED: CheckCircle2,
  CANCELLED: Slash,
  FAILED: XCircle,
  PAYMENT_FAILED: CreditCard,
  CREATION_FAILED: AlertTriangle,
};

const TONE_ICONS: Record<StatusTone, IconComponent> = {
  info: Info,
  success: CheckCircle2,
  warning: Clock,
  pending: Clock,
  danger: AlertCircle,
  neutral: Circle,
  expired: AlertCircle,
  paid: CheckCircle2,
};

const INVOICE_MAP: Record<
  string,
  { label: string; tone: StatusTone; icon?: IconComponent }
> = {
  PENDING: { label: "Pending", tone: "pending" },
  PAID: { label: "Paid", tone: "paid" },
  EXPIRED: { label: "Expired", tone: "expired" },
  REFUNDED: { label: "Refunded", tone: "info", icon: RotateCcw },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
  VOID: { label: "Void", tone: "neutral" },
};

const PAYMENT_LABELS: Record<string, string> = {
  PENDING: "Pending",
  PAID: "Paid",
  FAILED: "Failed",
  REFUNDED: "Refunded",
};

const FLOW_MAP: Record<string, { label: string; tone: StatusTone }> = {
  // Waiting
  REQUESTED: { label: "Requested", tone: "warning" },
  PENDING: { label: "Pending", tone: "warning" },
  NEW: { label: "New", tone: "warning" },
  OPEN: { label: "Open", tone: "warning" },
  IN_REVIEW: { label: "In review", tone: "info" },
  PROCESSING: { label: "Processing", tone: "info" },
  // Positive / Yes
  APPROVED: { label: "Approved", tone: "success" },
  REFUNDED: { label: "Refunded", tone: "success" },
  PAID: { label: "Paid", tone: "success" },
  ANSWERED: { label: "Answered", tone: "success" },
  ACTIVE: { label: "Active", tone: "success" },
  ENABLED: { label: "Enabled", tone: "success" },
  COMPLETED: { label: "Completed", tone: "success" },
  // Negative / No
  REJECTED: { label: "Rejected", tone: "danger" },
  DECLINED: { label: "Declined", tone: "danger" },
  FAILED: { label: "Failed", tone: "danger" },
  EXPIRED: { label: "Expired", tone: "danger" },
  DISABLED: { label: "Disabled", tone: "danger" },
  REVOKED: { label: "Revoked", tone: "danger" },
  // Ended / Neutral
  WITHDRAWN: { label: "Withdrawn", tone: "neutral" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
  RESOLVED: { label: "Resolved", tone: "neutral" },
  CLOSED: { label: "Closed", tone: "neutral" },
  ARCHIVED: { label: "Archived", tone: "neutral" },
};

const UNKNOWN_STATUS_HINT =
  "The server may be ahead of this build. Refresh, or tell engineering.";

function formatFallbackLabel(raw: string): string {
  if (!raw) return "Unknown";
  return raw
    .toLowerCase()
    .split("_")
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

/**
 * Canonical status pill for shipments, invoices, payments, and request/case flows.
 * Follows `Reference.dc.html` and `MLS.StatusBadge` tones, icons, and unknown-status fallback.
 */
function StatusBadge({
  status = "",
  kind = "shipment",
  label: labelOverride,
  tone: toneOverride,
  small = false,
  variant,
  icon,
  className,
  title,
  ...props
}: StatusBadgeProps) {
  const upper = status.toUpperCase();
  const resolvedVariant = variant ?? (kind === "flow" ? "soft" : "solid");

  let resolvedLabel: string;
  let resolvedTone: StatusTone;
  let DefaultIcon: IconComponent;
  let isUnknownShipment = false;

  if (kind === "invoice") {
    const entry = INVOICE_MAP[upper];
    resolvedLabel = labelOverride ?? entry?.label ?? formatFallbackLabel(status);
    resolvedTone = toneOverride ?? entry?.tone ?? "neutral";
    DefaultIcon = (!toneOverride && entry?.icon) || TONE_ICONS[resolvedTone];
  } else if (kind === "payment") {
    resolvedLabel = labelOverride ?? PAYMENT_LABELS[upper] ?? formatFallbackLabel(status);
    resolvedTone = toneOverride ?? getPaymentStatusTone(upper);
    DefaultIcon = TONE_ICONS[resolvedTone];
  } else if (kind === "flow") {
    const entry = FLOW_MAP[upper];
    resolvedLabel = labelOverride ?? entry?.label ?? formatFallbackLabel(status);
    resolvedTone = toneOverride ?? entry?.tone ?? "neutral";
    DefaultIcon = TONE_ICONS[resolvedTone];
  } else {
    const meta = getShipmentStatusMeta(upper);
    isUnknownShipment =
      Boolean(status) &&
      upper !== "LABEL_TO_PREPARE" &&
      !isKnownShipmentStatus(upper) &&
      !labelOverride &&
      !toneOverride;
    resolvedLabel = labelOverride ?? (status ? meta.label : "Unknown");
    resolvedTone = toneOverride ?? meta.tone;
    DefaultIcon =
      (!toneOverride && SHIPMENT_ICONS[upper]) || TONE_ICONS[resolvedTone];
  }

  const toneClasses =
    resolvedVariant === "soft"
      ? SOFT_TONE_CLASSES[resolvedTone]
      : SOLID_TONE_CLASSES[resolvedTone];

  const showIcon = icon !== null && (icon !== undefined || resolvedVariant === "solid");
  const iconSizeClass = small ? "size-3" : "size-4";

  const rolePrefix =
    kind === "invoice"
      ? "Invoice"
      : kind === "payment"
        ? "Payment"
        : kind === "flow"
          ? "Status"
          : "Shipment";

  return (
    <span
      data-slot="status-badge"
      data-kind={kind}
      data-tone={resolvedTone}
      role="status"
      aria-label={`${rolePrefix} status: ${resolvedLabel}`}
      title={title ?? (isUnknownShipment ? UNKNOWN_STATUS_HINT : undefined)}
      className={cn(
        "inline-flex w-fit shrink-0 items-center rounded-full font-semibold whitespace-nowrap select-none",
        resolvedVariant === "soft"
          ? "h-[22px] gap-1 px-2 text-[11px] leading-[14px] font-bold"
          : small
            ? "gap-1 py-1 pr-2 pl-1 text-xs leading-3"
            : "gap-1.5 py-1.5 pr-3 pl-1.5 text-[13px] leading-4",
        toneClasses,
        className,
      )}
      {...props}
    >
      {showIcon && (
        <span
          aria-hidden="true"
          className={cn("inline-flex shrink-0 items-center justify-center", iconSizeClass)}
        >
          {icon ?? <DefaultIcon className={iconSizeClass} strokeWidth={2.25} />}
        </span>
      )}
      <span>{resolvedLabel}</span>
    </span>
  );
}

export { StatusBadge };
