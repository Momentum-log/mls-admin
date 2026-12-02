"use client";

import { useState } from "react";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import CopyButton from "@/components/ui/copy-button";
import ConversionBadge from "@/components/ui/conversion-badge";
import { OverrideStatusModal } from "@/components/shipments/override-status-modal";
import { BypassPaymentModal } from "@/components/shipments/bypass-payment-modal";
import { formatDate, formatDateTime } from "@/utils/format-date";
import { formatPhoneNumber } from "@/utils/format-phone";
import { getLabelLinkProps, isServerLabelPath } from "@/utils/label-link";
import { ReplaceLabelSheet } from "@/components/fulfilment/prepare-label-sheet";
import {
  useDownloadShipmentLabel,
  useResendManualLabelEmail,
} from "@/hooks/admin/use-fulfilment";
import type { AdminShipment, AdminLead } from "@/types/admin-user-resources";
import {
  CreditCard,
  ExternalLink,
  User as UserIcon,
  FileText,
  Link2,
  Banknote,
  Trash2,
  CheckCircle2,
  History,
  Loader2,
  RotateCw,
  ClipboardList,
  Mail,
  FileUp,
  Send,
  Download,
  PencilLine,
} from "lucide-react";
import Link from "next/link";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  useCompleteShipment,
  useDeleteShipment,
  useRetryLabel,
  useShipmentHistory,
} from "@/hooks/shipments/use-shipments";
import {
  ActivityDetails,
  formatAction,
} from "@/components/activity/activity-details";
import { isMultiLegStatus } from "@/lib/shipment-status";
import { Can } from "@/components/auth/can";
import { ShipmentTaxPanel } from "@/components/vat/shipment-tax-panel";

/**
 * Props for ShipmentDetailSheet.
 */
interface ShipmentDetailSheetProps {
  /** The selected shipment to display, or null to close. */
  shipment: AdminShipment | null;
  /** Whether the sheet is open. */
  open: boolean;
  /** Callback to close the sheet. */
  onOpenChange: (open: boolean) => void;
  /** The correlated source estimate (if found). */
  linkedEstimate?: AdminLead | null;
}

/**
 * Formats an AdminShipmentAddress into readable lines.
 */
function formatAddress(addr: AdminShipment["pickupAddress"]): string {
  const lines = addr.streetLines?.join(", ") ?? "";
  return `${lines}, ${addr.city}, ${addr.stateOrProvinceCode} ${addr.postalCode}, ${addr.countryCode}`;
}

/**
 * Paid shipments in these states have no label yet and can ask the carrier
 * again: CREATION_FAILED after a refusal, CREATED/PAID when the old bypass
 * marked them paid without creating one. The server checks the same list.
 */
const RETRYABLE_LABEL_STATUSES = new Set(["CREATION_FAILED", "CREATED", "PAID"]);
const REPLACEABLE_LABEL_STATUSES = new Set([
  "PICKUP_SCHEDULED",
  "AWAITING_DROPOFF",
]);

/**
 * A slide-out sheet displaying full details for a single shipment.
 * Follows Shipments.dc.html: tracking header, contextual next-step card,
 * action toolbar, structured detail cards, VAT breakdown, and history.
 */
export default function ShipmentDetailSheet({
  shipment,
  open,
  onOpenChange,
  linkedEstimate,
}: ShipmentDetailSheetProps) {
  const [overrideModalOpen, setOverrideModalOpen] = useState(false);
  const [bypassModalOpen, setBypassModalOpen] = useState(false);
  const [replaceLabelOpen, setReplaceLabelOpen] = useState(false);
  const { mutate: retryLabel, isPending: isRetrying } = useRetryLabel();
  const { mutate: downloadLabel, isPending: isDownloadingLabel } =
    useDownloadShipmentLabel();
  const { mutate: resendLabelEmail, isPending: isResendingEmail } =
    useResendManualLabelEmail();
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [completeConfirmOpen, setCompleteConfirmOpen] = useState(false);
  const { mutate: deleteShipment, isPending: isDeleting } = useDeleteShipment();
  const { mutate: completeShipment, isPending: isCompleting } =
    useCompleteShipment();
  const {
    data: history,
    isLoading: isHistoryLoading,
    isError: isHistoryError,
  } = useShipmentHistory(open && shipment ? shipment.id : null);

  const handleDelete = (force: boolean) => {
    if (shipment) {
      deleteShipment({ id: shipment.id, force });
      setDeleteConfirmOpen(false);
      onOpenChange(false);
    }
  };

  if (!shipment) return null;

  const isManualPending = shipment.shipmentStatus === "LABEL_PENDING";
  const isHubRouted = isMultiLegStatus(shipment.shipmentStatus);
  const canComplete =
    shipment.shipmentStatus !== "COMPLETED" &&
    shipment.shipmentStatus !== "CANCELLED";
  const canRetryLabel =
    shipment.paymentStatus === "PAID" &&
    !shipment.labelUrl &&
    RETRYABLE_LABEL_STATUSES.has(shipment.shipmentStatus);
  const canReplaceLabel =
    shipment.labelSource === "ADMIN_UPLOAD" &&
    REPLACEABLE_LABEL_STATUSES.has(shipment.shipmentStatus);
  const amountLabel = `${shipment.actualPrice} ${shipment.currency}`;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right">
        <SheetHeader>
          <div className="space-y-2 pr-8">
            <div className="flex items-center gap-1.5">
              <SheetTitle className="font-mono text-xl font-bold text-admin-ink">
                {shipment.customTrackingNumber}
              </SheetTitle>
              <CopyButton
                text={shipment.customTrackingNumber}
                tooltipText="Copy tracking #"
              />
            </div>
            <SheetDescription className="sr-only">
              Shipment details for {shipment.customTrackingNumber}
            </SheetDescription>
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge status={shipment.shipmentStatus} small />
              <StatusBadge
                status={shipment.paymentStatus}
                kind="payment"
                variant="soft"
                small
              />
              {shipment.carrier?.name && (
                <Badge variant="neutral">
                  {shipment.carrier.name}
                  {shipment.labelSource === "ADMIN_UPLOAD" ? " · Manual" : ""}
                </Badge>
              )}
              {isHubRouted && <Badge variant="violet">Hub-routed</Badge>}
              {shipment.manualOverride && (
                <Badge variant="info">Manual override</Badge>
              )}
            </div>
          </div>
        </SheetHeader>

        <SheetBody>
          {/* Contextual Next Step callout */}
          {isManualPending && (
            <div className="flex flex-col gap-2.5 rounded-2xl border-2 border-primary bg-admin-tint p-4">
              <span className="mls-eyebrow">Next step · Manual fulfilment</span>
              <strong className="text-[17px] leading-6 font-bold text-admin-ink">
                Book on {shipment.carrier?.name ?? "the carrier"}&apos;s site and
                upload the label
              </strong>
              <span className="text-[13px] leading-[18px] text-admin-strong">
                Paid on a manual-fulfilment carrier. Saving the label emails the
                customer and turns tracking on.
              </span>
              <Button asChild className="self-start">
                <Link href={`/dashboard/fulfilment?shipment=${shipment.id}`}>
                  <ClipboardList className="size-4" />
                  Prepare label
                </Link>
              </Button>
            </div>
          )}

          {/* Action toolbar */}
          <div className="flex flex-wrap gap-2">
            <Can do="shipment:write" fallback="disable">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setOverrideModalOpen(true)}
              >
                <PencilLine className="size-3.5" />
                Override status
              </Button>
            </Can>

            {shipment.paymentStatus !== "PAID" && (
              <Can do="shipment:write" fallback="disable">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setBypassModalOpen(true)}
                >
                  <Banknote className="size-3.5" />
                  Record a payment
                </Button>
              </Can>
            )}

            {canComplete && (
              <Can do="shipment:write" fallback="disable">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCompleteConfirmOpen(true)}
                >
                  <CheckCircle2 className="size-3.5" />
                  Mark completed
                </Button>
              </Can>
            )}

            {canRetryLabel && (
              <Can do="shipment:write" fallback="disable">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isRetrying}
                  onClick={() => retryLabel(shipment.id)}
                >
                  <RotateCw
                    className={`size-3.5 ${isRetrying ? "animate-spin" : ""}`}
                  />
                  {isRetrying ? "Asking carrier…" : "Retry label"}
                </Button>
              </Can>
            )}

            {shipment.labelUrl &&
              (isServerLabelPath(shipment.labelUrl) ? (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isDownloadingLabel}
                  onClick={() =>
                    downloadLabel({
                      shipmentId: shipment.id,
                      reference: shipment.customTrackingNumber,
                    })
                  }
                >
                  {isDownloadingLabel ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Download className="size-3.5" />
                  )}
                  {isDownloadingLabel ? "Downloading…" : "Download label"}
                </Button>
              ) : (
                <Button variant="outline" size="sm" asChild>
                  <a
                    {...getLabelLinkProps(
                      shipment.labelUrl,
                      shipment.customTrackingNumber,
                    )}
                  >
                    <ExternalLink className="size-3.5" />
                    View label
                  </a>
                </Button>
              ))}

            {canReplaceLabel && (
              <Can do="shipment:write" fallback="disable">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setReplaceLabelOpen(true)}
                >
                  <FileUp className="size-3.5" />
                  Replace label
                </Button>
              </Can>
            )}

            {(shipment.labelSource === "ADMIN_UPLOAD" || shipment.labelUrl) && (
              <Can do="shipment:write" fallback="disable">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isResendingEmail}
                  onClick={() => resendLabelEmail(shipment.id)}
                >
                  {isResendingEmail ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Send className="size-3.5" />
                  )}
                  {isResendingEmail ? "Sending…" : "Resend label email"}
                </Button>
              </Can>
            )}

            <Can do="email:write">
              <Button variant="outline" size="sm" asChild>
                <Link
                  href={`/dashboard/emails?${new URLSearchParams({
                    to: shipment.user.email,
                    subject: `Your shipment ${shipment.customTrackingNumber}`,
                  })}`}
                >
                  <Mail className="size-3.5" />
                  Email customer
                </Link>
              </Button>
            </Can>

            <Can do="shipment:write" fallback="disable">
              <Button
                variant="destructive-outline"
                size="sm"
                onClick={() => setDeleteConfirmOpen(true)}
              >
                <Trash2 className="size-3.5" />
                Delete
              </Button>
            </Can>
          </div>

          {/* Customer & Route */}
          <Card>
            <CardHeader>
              <CardTitle>
                <UserIcon className="size-4 text-primary" />
                Customer and route
              </CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-sm">
                <dt className="text-muted-foreground">Customer</dt>
                <dd className="flex flex-wrap items-center gap-1.5 font-semibold text-admin-ink">
                  <span>{shipment.user.name}</span>
                  <span className="font-mono text-xs font-medium text-muted-foreground">
                    {shipment.user.userCode}
                  </span>
                  <CopyButton
                    text={shipment.user.userCode}
                    tooltipText="Copy user code"
                  />
                </dd>

                <dt className="text-muted-foreground">Email</dt>
                <dd className="flex items-center gap-1 font-medium text-admin-strong">
                  <span className="truncate">{shipment.user.email}</span>
                  <CopyButton text={shipment.user.email} tooltipText="Copy" />
                </dd>

                <dt className="text-muted-foreground">From</dt>
                <dd className="space-y-0.5 font-semibold text-admin-ink">
                  <div>{formatAddress(shipment.pickupAddress)}</div>
                  {shipment.pickupAddress.contact && (
                    <div className="text-xs font-normal text-muted-foreground">
                      {shipment.pickupAddress.contact.personName}
                      {shipment.pickupAddress.contact.phoneNumber &&
                        ` · ${formatPhoneNumber(shipment.pickupAddress.contact.phoneNumber)}`}
                    </div>
                  )}
                </dd>

                <dt className="text-muted-foreground">To</dt>
                <dd className="space-y-0.5 font-semibold text-admin-ink">
                  <div>{formatAddress(shipment.dropoffAddress)}</div>
                  {shipment.dropoffAddress.contact && (
                    <div className="text-xs font-normal text-muted-foreground">
                      {shipment.dropoffAddress.contact.personName}
                      {shipment.dropoffAddress.contact.phoneNumber &&
                        ` · ${formatPhoneNumber(shipment.dropoffAddress.contact.phoneNumber)}`}
                    </div>
                  )}
                </dd>

                <dt className="text-muted-foreground">Package</dt>
                <dd className="font-semibold tabular-nums text-admin-ink">
                  {shipment.weight?.value ?? "—"} {shipment.weight?.units ?? ""}
                  {shipment.dimensions
                    ? ` · ${shipment.dimensions.length}×${shipment.dimensions.width}×${shipment.dimensions.height} ${shipment.dimensions.units}`
                    : ""}
                </dd>

                <dt className="text-muted-foreground">Service</dt>
                <dd className="font-semibold text-admin-ink">
                  {shipment.serviceName}
                  {shipment.carrier?.name ? (
                    <span className="ml-1.5 font-normal text-muted-foreground">
                      ({shipment.carrier.name})
                    </span>
                  ) : null}
                </dd>

                {shipment.carrierTrackingNumber && (
                  <>
                    <dt className="text-muted-foreground">Carrier #</dt>
                    <dd className="flex items-center gap-1.5 font-mono font-semibold text-admin-ink">
                      <span>{shipment.carrierTrackingNumber}</span>
                      <CopyButton
                        text={shipment.carrierTrackingNumber}
                        tooltipText="Copy"
                      />
                      {shipment.carrierTrackingUrl && (
                        <a
                          href={shipment.carrierTrackingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Open the carrier's tracking page"
                          className="text-primary hover:text-brand-blue-hover"
                        >
                          <ExternalLink className="size-3.5" />
                        </a>
                      )}
                    </dd>
                  </>
                )}
              </dl>
            </CardContent>
          </Card>

          {/* Pricing & Timestamps */}
          <Card>
            <CardHeader>
              <CardTitle>
                <CreditCard className="size-4 text-primary" />
                Pricing and dates
              </CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted-foreground">Customer price</dt>
                <dd className="font-bold tabular-nums text-admin-ink">
                  {shipment.actualPrice} {shipment.currency}
                </dd>
                <dt className="text-muted-foreground">Carrier cost</dt>
                <dd className="font-semibold tabular-nums text-admin-strong">
                  {shipment.carrierPrice} {shipment.currency}
                </dd>
                <dt className="text-muted-foreground">Created</dt>
                <dd className="font-medium text-admin-strong">
                  {formatDateTime(shipment.createdAt)}
                </dd>
                <dt className="text-muted-foreground">Updated</dt>
                <dd className="font-medium text-admin-strong">
                  {formatDateTime(shipment.updatedAt)}
                </dd>
              </dl>
            </CardContent>
          </Card>

          {/* VAT & Tax Panel */}
          <ShipmentTaxPanel shipmentId={shipment.id} />

          {/* Source Estimate Correlation */}
          <Card>
            <CardHeader>
              <CardTitle>
                <Link2 className="size-4 text-primary" />
                Source estimate
              </CardTitle>
              {linkedEstimate && <ConversionBadge converted={true} />}
            </CardHeader>
            <CardContent>
              {linkedEstimate ? (
                <div className="space-y-2 rounded-xl border border-success/30 bg-success-soft p-3.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-success-fg">
                    <FileText className="size-4" />
                    Estimate matched
                  </div>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                    <dt className="text-admin-subtle">Route</dt>
                    <dd className="text-right font-semibold text-admin-ink">
                      {linkedEstimate.pickupLocation.city},{" "}
                      {linkedEstimate.pickupLocation.countryCode} →{" "}
                      {linkedEstimate.dropoffLocation.city},{" "}
                      {linkedEstimate.dropoffLocation.countryCode}
                    </dd>
                    <dt className="text-admin-subtle">Estimated</dt>
                    <dd className="text-right font-semibold text-admin-ink">
                      {formatDate(linkedEstimate.createdAt)}
                    </dd>
                    <dt className="text-admin-subtle">Rates offered</dt>
                    <dd className="text-right font-semibold tabular-nums text-admin-ink">
                      {linkedEstimate.rates?.length ?? 0} rate
                      {(linkedEstimate.rates?.length ?? 0) !== 1 ? "s" : ""}
                    </dd>
                    <dt className="text-admin-subtle">Estimate ID</dt>
                    <dd className="flex items-center justify-end gap-1 font-mono text-xs font-semibold text-admin-ink">
                      <span>{linkedEstimate.id.slice(0, 8)}…</span>
                      <CopyButton
                        text={linkedEstimate.id}
                        tooltipText="Copy estimate ID"
                      />
                    </dd>
                  </dl>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No matching estimate found for this shipment.
                </p>
              )}
            </CardContent>
          </Card>

          {/* History */}
          <Card>
            <CardHeader>
              <CardTitle>
                <History className="size-4 text-primary" />
                History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isHistoryLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin text-primary" />
                  Loading history…
                </div>
              ) : isHistoryError ? (
                <p className="text-sm text-muted-foreground">
                  History is unavailable on this server version.
                </p>
              ) : !history?.length ? (
                <p className="text-sm text-muted-foreground">
                  No staff changes recorded.
                </p>
              ) : (
                <ol className="space-y-3">
                  {history.map((entry) => (
                    <li
                      key={entry.id}
                      className="space-y-1 border-b border-admin-line-soft pb-3 text-sm last:border-b-0 last:pb-0"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge variant="neutral">
                          {formatAction(entry.action)}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {formatDateTime(entry.timestamp)}
                          {entry.admin ? ` · ${entry.admin.name}` : ""}
                        </span>
                      </div>
                      <ActivityDetails details={entry.details} />
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </SheetBody>
      </SheetContent>

      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="Delete Shipment?"
        description="This will permanently remove this shipment. If it has active tracking, it may affect historical logs."
        resourceName="Shipment"
        destructive
        enableForce
        onConfirm={handleDelete}
        isLoading={isDeleting}
      />

      <ConfirmDialog
        open={completeConfirmOpen}
        onOpenChange={setCompleteConfirmOpen}
        title="Mark this shipment completed?"
        description="The shipment is closed as COMPLETED and the customer is emailed that it is done."
        confirmLabel="Mark Completed"
        isLoading={isCompleting}
        onConfirm={() =>
          completeShipment(shipment.id, {
            onSettled: () => setCompleteConfirmOpen(false),
            onSuccess: () => onOpenChange(false),
          })
        }
      />

      {/* Modals */}
      <OverrideStatusModal
        shipmentId={shipment.id}
        trackingNumber={shipment.customTrackingNumber}
        currentStatus={shipment.shipmentStatus}
        currentSync={shipment.trackingSyncEnabled}
        isOpen={overrideModalOpen}
        onClose={() => setOverrideModalOpen(false)}
        isMultiLeg={isHubRouted}
      />
      <BypassPaymentModal
        shipmentId={shipment.id}
        trackingNumber={shipment.customTrackingNumber}
        amountLabel={amountLabel}
        isOpen={bypassModalOpen}
        onClose={() => setBypassModalOpen(false)}
      />
      <ReplaceLabelSheet
        shipment={shipment}
        open={replaceLabelOpen}
        onOpenChange={setReplaceLabelOpen}
      />
    </Sheet>
  );
}
