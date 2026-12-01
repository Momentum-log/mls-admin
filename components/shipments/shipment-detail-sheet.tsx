"use client";

import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  Truck,
  MapPin,
  Package,
  CreditCard,
  ExternalLink,
  User as UserIcon,
  FileText,
  Link2,
  Shield,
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
import {
  getPaymentStatusVariant,
  getShipmentStatusMeta,
  isMultiLegStatus,
} from "@/lib/shipment-status";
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
const REPLACEABLE_LABEL_STATUSES = new Set(["PICKUP_SCHEDULED", "AWAITING_DROPOFF"]);

/**
 * A slide-out sheet displaying full details for a single shipment.
 * Includes addresses, package info, pricing, carrier, user info,
 * and a "Source Estimate" section when correlation data is available.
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

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5" />
            Shipment Details
          </SheetTitle>
          <SheetDescription>
            <span className="font-mono">{shipment.customTrackingNumber}</span>
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-6 px-4 pb-6">
          {/* Status Row */}
          <div className="flex items-center gap-3 flex-wrap">
            <Badge
              variant={getShipmentStatusMeta(shipment.shipmentStatus).variant}
            >
              {getShipmentStatusMeta(shipment.shipmentStatus).label}
            </Badge>
            {isMultiLegStatus(shipment.shipmentStatus) && (
              <Badge variant="outline" className="border-brand-blue/40">
                Hub-routed
              </Badge>
            )}
            <Badge variant={getPaymentStatusVariant(shipment.paymentStatus)}>
              {shipment.paymentStatus}
            </Badge>
            {shipment.manualOverride && (
              <Badge variant="secondary">Manual Override</Badge>
            )}
          </div>

          {/* Source Estimate Correlation */}
          <section className="space-y-2">
            <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
              <Link2 className="h-3.5 w-3.5" />
              Source Estimate
            </h4>
            {linkedEstimate ? (
              <div className="rounded-md border border-green-200 bg-green-50 p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-green-600" />
                  <span className="text-sm font-medium text-green-800">
                    Estimate Found
                  </span>
                  <ConversionBadge converted={true} />
                </div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-green-700">Route</span>
                    <span className="text-green-900">
                      {linkedEstimate.pickupLocation.city},{" "}
                      {linkedEstimate.pickupLocation.countryCode} →{" "}
                      {linkedEstimate.dropoffLocation.city},{" "}
                      {linkedEstimate.dropoffLocation.countryCode}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-700">Estimated</span>
                    <span className="text-green-900">
                      {formatDate(linkedEstimate.createdAt)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-700">Rates Offered</span>
                    <span className="text-green-900">
                      {linkedEstimate.rates?.length ?? 0} rate
                      {(linkedEstimate.rates?.length ?? 0) !== 1 ? "s" : ""}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-green-700">Estimate ID</span>
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-xs text-green-900">
                        {linkedEstimate.id.slice(0, 8)}…
                      </span>
                      <CopyButton
                        text={linkedEstimate.id}
                        tooltipText="Copy estimate ID"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-md border border-dashed p-3">
                <p className="text-sm text-muted-foreground">
                  No matching estimate found for this shipment.
                </p>
              </div>
            )}
          </section>

          {/* Tracking Numbers */}
          <section className="space-y-2">
            <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
              Tracking
            </h4>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Custom #</span>
                <div className="flex items-center gap-1">
                  <span className="font-mono">
                    {shipment.customTrackingNumber}
                  </span>
                  <CopyButton
                    text={shipment.customTrackingNumber}
                    tooltipText="Copy"
                  />
                </div>
              </div>
              {shipment.carrierTrackingNumber && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Carrier #</span>
                  <div className="flex items-center gap-1">
                    <span className="font-mono">
                      {shipment.carrierTrackingNumber}
                    </span>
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
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Addresses */}
          <section className="space-y-3">
            <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" />
              Addresses
            </h4>
            <div className="space-y-3">
              <div className="rounded-md border p-3 space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  PICKUP
                </p>
                <p className="text-sm">
                  {formatAddress(shipment.pickupAddress)}
                </p>
                {shipment.pickupAddress.contact && (
                  <p className="text-xs text-muted-foreground">
                    {shipment.pickupAddress.contact.personName}
                    {shipment.pickupAddress.contact.phoneNumber &&
                      ` · ${formatPhoneNumber(shipment.pickupAddress.contact.phoneNumber)}`}
                  </p>
                )}
              </div>
              <div className="rounded-md border p-3 space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  DROPOFF
                </p>
                <p className="text-sm">
                  {formatAddress(shipment.dropoffAddress)}
                </p>
                {shipment.dropoffAddress.contact && (
                  <p className="text-xs text-muted-foreground">
                    {shipment.dropoffAddress.contact.personName}
                    {shipment.dropoffAddress.contact.phoneNumber &&
                      ` · ${formatPhoneNumber(shipment.dropoffAddress.contact.phoneNumber)}`}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Package */}
          <section className="space-y-2">
            <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
              <Package className="h-3.5 w-3.5" />
              Package
            </h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Weight</span>
                <span>
                  {shipment.weight?.value ?? "—"} {shipment.weight?.units ?? ""}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Dimensions</span>
                <span>
                  {shipment.dimensions
                    ? `${shipment.dimensions.length}×${shipment.dimensions.width}×${shipment.dimensions.height} ${shipment.dimensions.units}`
                    : "—"}
                </span>
              </div>
            </div>
          </section>

          {/* Pricing & Service */}
          <section className="space-y-2">
            <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
              <CreditCard className="h-3.5 w-3.5" />
              Pricing & Service
            </h4>
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Carrier</span>
                <span>{shipment.carrier?.name ?? "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Service</span>
                <span>{shipment.serviceName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Carrier Price</span>
                <span>
                  {shipment.carrierPrice} {shipment.currency}
                </span>
              </div>
              <div className="flex justify-between font-medium">
                <span className="text-muted-foreground">Actual Price</span>
                <span>
                  {shipment.actualPrice} {shipment.currency}
                </span>
              </div>
            </div>
          </section>

          {/* User */}
          <section className="space-y-2">
            <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
              <UserIcon className="h-3.5 w-3.5" />
              User
            </h4>
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Name</span>
                <span>{shipment.user.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Email</span>
                <div className="flex items-center gap-1">
                  <span>{shipment.user.email}</span>
                  <CopyButton text={shipment.user.email} tooltipText="Copy" />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Code</span>
                <div className="flex items-center gap-1">
                  <span className="font-mono">{shipment.user.userCode}</span>
                  <CopyButton
                    text={shipment.user.userCode}
                    tooltipText="Copy"
                  />
                </div>
              </div>
            </div>
          </section>

          <ShipmentTaxPanel shipmentId={shipment.id} />

          {/* Timestamps */}
          <section className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Created</span>
              <span>{formatDateTime(shipment.createdAt)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Updated</span>
              <span>{formatDateTime(shipment.updatedAt)}</span>
            </div>
          </section>

          {/* Label link */}
          {shipment.labelUrl &&
            (isServerLabelPath(shipment.labelUrl) ? (
              <Button
                variant="outline"
                className="w-full"
                disabled={isDownloadingLabel}
                onClick={() =>
                  downloadLabel({
                    shipmentId: shipment.id,
                    reference: shipment.customTrackingNumber,
                  })
                }
              >
                {isDownloadingLabel ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Download className="mr-2 h-4 w-4" />
                )}
                {isDownloadingLabel
                  ? "Downloading label…"
                  : "Download Shipping Label"}
              </Button>
            ) : (
              <Button variant="outline" className="w-full" asChild>
                <a
                  {...getLabelLinkProps(
                    shipment.labelUrl,
                    shipment.customTrackingNumber,
                  )}
                >
                  <ExternalLink className="mr-2 h-4 w-4" />
                  View Shipping Label
                </a>
              </Button>
            ))}

          {/* History */}
          <section className="space-y-2 pt-2 border-t">
            <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
              <History className="h-3.5 w-3.5" />
              History
            </h4>
            {isHistoryLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-brand-blue" />
            ) : isHistoryError ? (
              <p className="text-sm text-muted-foreground">
                History is unavailable on this server version.
              </p>
            ) : !history?.length ? (
              <p className="text-sm text-muted-foreground">
                No staff changes recorded.
              </p>
            ) : (
              <ol className="space-y-2">
                {history.map((entry) => (
                  <li key={entry.id} className="text-sm">
                    <span className="font-medium">
                      {formatAction(entry.action)}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {formatDateTime(entry.timestamp)}
                      {entry.admin ? ` · ${entry.admin.name}` : ""}
                    </span>
                    <ActivityDetails details={entry.details} />
                  </li>
                ))}
              </ol>
            )}
          </section>

          {/* History */}
          <section className="space-y-2 pt-2 border-t">
            <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
              <History className="h-3.5 w-3.5" />
              History
            </h4>
            {isHistoryLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-brand-blue" />
            ) : isHistoryError ? (
              <p className="text-sm text-muted-foreground">
                History is unavailable on this server version.
              </p>
            ) : !history?.length ? (
              <p className="text-sm text-muted-foreground">
                No staff changes recorded.
              </p>
            ) : (
              <ol className="space-y-2">
                {history.map((entry) => (
                  <li key={entry.id} className="text-sm">
                    <span className="font-medium">
                      {formatAction(entry.action)}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {formatDateTime(entry.timestamp)}
                      {entry.admin ? ` · ${entry.admin.name}` : ""}
                    </span>
                    <ActivityDetails details={entry.details} />
                  </li>
                ))}
              </ol>
            )}
          </section>

          {/* Admin Actions */}
          <section className="space-y-2 pt-2 border-t">
            <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5" />
              Admin Actions
            </h4>
            <div className="flex flex-col gap-2">
              <Can do="shipment:write" fallback="disable">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setOverrideModalOpen(true)}
                >
                  <Shield className="mr-2 h-4 w-4" />
                  Update Status
                </Button>
              </Can>
              {shipment.shipmentStatus !== "COMPLETED" &&
                shipment.shipmentStatus !== "CANCELLED" && (
                  <Can do="shipment:write" fallback="disable">
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => setCompleteConfirmOpen(true)}
                    >
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Mark Completed
                    </Button>
                  </Can>
                )}
              {shipment.paymentStatus === "PAID" &&
                !shipment.labelUrl &&
                RETRYABLE_LABEL_STATUSES.has(shipment.shipmentStatus) && (
                  <Can do="shipment:write" fallback="disable">
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      disabled={isRetrying}
                      onClick={() => retryLabel(shipment.id)}
                    >
                      <RotateCw
                        className={`mr-2 h-4 w-4 ${isRetrying ? "animate-spin" : ""}`}
                      />
                      {isRetrying ? "Asking the carrier…" : "Retry label"}
                    </Button>
                  </Can>
                )}
              {shipment.shipmentStatus === "LABEL_PENDING" && (
                <Button variant="outline" className="w-full justify-start" asChild>
                  <Link href={`/dashboard/fulfilment?shipment=${shipment.id}`}>
                    <ClipboardList className="mr-2 h-4 w-4" />
                    Prepare label (manual)
                  </Link>
                </Button>
              )}
              {shipment.labelSource === "ADMIN_UPLOAD" &&
                REPLACEABLE_LABEL_STATUSES.has(shipment.shipmentStatus) && (
                  <Can do="shipment:write" fallback="disable">
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => setReplaceLabelOpen(true)}
                    >
                      <FileUp className="mr-2 h-4 w-4" />
                      Replace label
                    </Button>
                  </Can>
                )}
              {(shipment.labelSource === "ADMIN_UPLOAD" || shipment.labelUrl) && (
                <Can do="shipment:write" fallback="disable">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    disabled={isResendingEmail}
                    onClick={() => resendLabelEmail(shipment.id)}
                  >
                    {isResendingEmail ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="mr-2 h-4 w-4" />
                    )}
                    {isResendingEmail
                      ? "Sending label email…"
                      : "Resend label email"}
                  </Button>
                </Can>
              )}
              <Can do="email:write">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  asChild
                >
                  <Link
                    href={`/dashboard/emails?${new URLSearchParams({
                      to: shipment.user.email,
                      subject: `Your shipment ${shipment.customTrackingNumber}`,
                    })}`}
                  >
                    <Mail className="mr-2 h-4 w-4" />
                    Email customer
                  </Link>
                </Button>
              </Can>
              {shipment.paymentStatus !== "PAID" && (
                <Can do="shipment:write" fallback="disable">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => setBypassModalOpen(true)}
                  >
                    <Banknote className="mr-2 h-4 w-4" />
                    Record a payment
                  </Button>
                </Can>
              )}
              <Can do="shipment:write" fallback="disable">
                <Button
                  variant="destructive"
                  className="w-full justify-start mt-2"
                  onClick={() => setDeleteConfirmOpen(true)}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Shipment
                </Button>
              </Can>
            </div>
          </section>
        </div>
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
            // The row behind this sheet is a snapshot; close so the
            // refreshed list shows the new status.
            onSuccess: () => onOpenChange(false),
          })
        }
      />

      {/* Modals */}
      <OverrideStatusModal
        shipmentId={shipment.id}
        currentStatus={shipment.shipmentStatus}
        currentSync={shipment.trackingSyncEnabled}
        isOpen={overrideModalOpen}
        onClose={() => setOverrideModalOpen(false)}
        isMultiLeg={isMultiLegStatus(shipment.shipmentStatus)}
      />
      <BypassPaymentModal
        shipmentId={shipment.id}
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
