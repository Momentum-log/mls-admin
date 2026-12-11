"use client";

import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import CopyButton from "@/components/ui/copy-button";
import ConversionBadge from "@/components/ui/conversion-badge";
import QuoteOptionsCard from "@/components/shipments/quote-options-card";
import { formatDate, formatDateTime } from "@/utils/format-date";
import type { AdminLead, AdminShipment } from "@/types/admin-user-resources";
import {
  FileText,
  MapPin,
  CreditCard,
  User as UserIcon,
  Truck,
  Link2,
} from "lucide-react";

/**
 * Props for EstimateDetailSheet.
 */
interface EstimateDetailSheetProps {
  /** The selected estimate to display, or null to close. */
  estimate: AdminLead | null;
  /** Whether the sheet is open. */
  open: boolean;
  /** Callback to close the sheet. */
  onOpenChange: (open: boolean) => void;
  /** The correlated shipment created from this estimate (if found). */
  linkedShipment?: AdminShipment | null;
}

/**
 * Formats an AdminLeadLocation into readable lines.
 */
function formatLocation(loc: AdminLead["pickupLocation"]): string {
  const lines = loc.streetLines?.join(", ") ?? "";
  return `${lines}, ${loc.city}, ${loc.stateOrProvinceCode} ${loc.postalCode}, ${loc.countryCode}`;
}

/** City and country only, for the journey line on a multi-leg option. */
function shortPlace(loc: AdminLead["pickupLocation"]): string {
  return [loc.city, loc.countryCode].filter(Boolean).join(", ");
}

/**
 * A slide-out sheet displaying full details for a single shipping estimate.
 * Includes locations, package info, the options the customer saw (leg by
 * leg), the direct carrier rates, conversion status,
 * contact info, user info, and a "Created Shipment" section when
 * correlation data is available.
 */
export default function EstimateDetailSheet({
  estimate,
  open,
  onOpenChange,
  linkedShipment,
}: EstimateDetailSheetProps) {
  if (!estimate) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right">
        <SheetHeader>
          <div className="space-y-1.5 pr-8">
            <SheetTitle className="flex items-center gap-2 text-lg font-bold text-admin-ink">
              <FileText className="size-5 text-primary" />
              Estimate details
            </SheetTitle>
            <SheetDescription className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
              <span>{estimate.id}</span>
              <CopyButton text={estimate.id} tooltipText="Copy estimate ID" />
            </SheetDescription>
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <ConversionBadge
                converted={estimate.converted || !!linkedShipment}
              />
              {!estimate.user && <Badge variant="neutral">Guest</Badge>}
            </div>
          </div>
        </SheetHeader>

        <SheetBody>
          {/* Created Shipment Correlation */}
          <Card>
            <CardHeader>
              <CardTitle>
                <Link2 className="size-4 text-primary" />
                Created shipment
              </CardTitle>
            </CardHeader>
            <CardContent>
              {linkedShipment ? (
                <div className="space-y-2.5 rounded-xl border border-success/30 bg-success-soft p-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Truck className="size-4 text-success-fg" />
                    <span className="text-sm font-bold text-success-fg">
                      Shipment created
                    </span>
                    <StatusBadge
                      status={linkedShipment.shipmentStatus}
                      small
                    />
                  </div>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                    <dt className="text-admin-subtle">Tracking #</dt>
                    <dd className="flex items-center justify-end gap-1 font-mono font-semibold text-admin-ink">
                      <span>{linkedShipment.customTrackingNumber}</span>
                      <CopyButton
                        text={linkedShipment.customTrackingNumber}
                        tooltipText="Copy tracking #"
                      />
                    </dd>
                    <dt className="text-admin-subtle">Carrier</dt>
                    <dd className="text-right font-semibold text-admin-ink">
                      {linkedShipment.carrier?.name ?? "—"}
                    </dd>
                    <dt className="text-admin-subtle">Service</dt>
                    <dd className="text-right font-semibold text-admin-ink">
                      {linkedShipment.serviceName}
                    </dd>
                    <dt className="text-admin-subtle">Price</dt>
                    <dd className="text-right font-semibold tabular-nums text-admin-ink">
                      {linkedShipment.actualPrice} {linkedShipment.currency}
                    </dd>
                    <dt className="text-admin-subtle">Payment</dt>
                    <dd className="flex justify-end">
                      <StatusBadge
                        status={linkedShipment.paymentStatus}
                        kind="payment"
                        variant="soft"
                        small
                      />
                    </dd>
                    <dt className="text-admin-subtle">Shipped</dt>
                    <dd className="text-right font-semibold text-admin-ink">
                      {formatDate(linkedShipment.createdAt)}
                    </dd>
                  </dl>
                </div>
              ) : estimate.converted ? (
                <div className="mls-note mls-note-warn">
                  <span>
                    Marked as converted, but matching shipment was not found in
                    loaded data.
                  </span>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  This estimate has not been converted into a shipment.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Locations & Package */}
          <Card>
            <CardHeader>
              <CardTitle>
                <MapPin className="size-4 text-primary" />
                Route and package
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted-foreground">From</dt>
                <dd className="font-semibold text-admin-ink">
                  {formatLocation(estimate.pickupLocation)}
                </dd>
                <dt className="text-muted-foreground">To</dt>
                <dd className="font-semibold text-admin-ink">
                  {formatLocation(estimate.dropoffLocation)}
                </dd>
                <dt className="text-muted-foreground">Weight</dt>
                <dd className="font-semibold tabular-nums text-admin-ink">
                  {estimate.weight?.value ?? "—"} {estimate.weight?.units ?? ""}
                </dd>
                <dt className="text-muted-foreground">Dimensions</dt>
                <dd className="font-semibold tabular-nums text-admin-ink">
                  {estimate.dimensions
                    ? `${estimate.dimensions.length}×${estimate.dimensions.width}×${estimate.dimensions.height} ${estimate.dimensions.units}`
                    : "—"}
                </dd>
              </dl>
            </CardContent>
          </Card>

          {/* Options the customer saw, leg by leg */}
          <QuoteOptionsCard
            options={estimate.quoteOptions}
            unusedRoutes={estimate.unusedRoutes}
            pickup={shortPlace(estimate.pickupLocation)}
            dropoff={shortPlace(estimate.dropoffLocation)}
          />

          {/* Rates */}
          <Card>
            <CardHeader>
              <CardTitle>
                <CreditCard className="size-4 text-primary" />
                Direct carrier rates ({estimate.rates?.length ?? 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {estimate.rates?.length ? (
                <div className="space-y-2">
                  {estimate.rates.map((rate, i) => {
                    const isSelectedRate =
                      linkedShipment?.serviceType === rate.serviceType;

                    return (
                      <div
                        key={`${rate.serviceType}-${i}`}
                        className={`space-y-1.5 rounded-xl border p-3 ${
                          isSelectedRate
                            ? "border-success/40 bg-success-soft"
                            : "border-border bg-card"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-admin-ink">
                            {rate.serviceName}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {isSelectedRate && (
                              <Badge variant="success">Selected</Badge>
                            )}
                            <Badge variant="neutral">{rate.carrier}</Badge>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">
                            {rate.deliveryDescription ?? "—"}
                          </span>
                          <span className="font-bold tabular-nums text-admin-ink">
                            {rate.actualPrice} {rate.currency}
                          </span>
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
                          <span>Carrier price</span>
                          <span>
                            {rate.carrierPrice} {rate.currency}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No rates available.
                </p>
              )}
            </CardContent>
          </Card>

          {/* User or Guest Contact */}
          <Card>
            <CardHeader>
              <CardTitle>
                <UserIcon className="size-4 text-primary" />
                {estimate.user ? "Customer" : "Guest contact"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                {estimate.user ? (
                  <>
                    <dt className="text-muted-foreground">Name</dt>
                    <dd className="font-semibold text-admin-ink">
                      {estimate.user.name}
                    </dd>
                    <dt className="text-muted-foreground">Email</dt>
                    <dd className="flex items-center gap-1 font-semibold text-admin-ink">
                      <span className="truncate">{estimate.user.email}</span>
                      <CopyButton
                        text={estimate.user.email}
                        tooltipText="Copy"
                      />
                    </dd>
                    <dt className="text-muted-foreground">Code</dt>
                    <dd className="flex items-center gap-1 font-mono font-semibold text-admin-ink">
                      <span>{estimate.user.userCode}</span>
                      <CopyButton
                        text={estimate.user.userCode}
                        tooltipText="Copy"
                      />
                    </dd>
                  </>
                ) : (
                  <>
                    {estimate.email && (
                      <>
                        <dt className="text-muted-foreground">Email</dt>
                        <dd className="flex items-center gap-1 font-semibold text-admin-ink">
                          <span className="truncate">{estimate.email}</span>
                          <CopyButton
                            text={estimate.email}
                            tooltipText="Copy email"
                          />
                        </dd>
                      </>
                    )}
                    {estimate.phone && (
                      <>
                        <dt className="text-muted-foreground">Phone</dt>
                        <dd className="flex items-center gap-1 font-semibold text-admin-ink">
                          <span>{estimate.phone}</span>
                          <CopyButton
                            text={estimate.phone}
                            tooltipText="Copy phone"
                          />
                        </dd>
                      </>
                    )}
                    {estimate.guestId && (
                      <>
                        <dt className="text-muted-foreground">Guest ID</dt>
                        <dd className="flex items-center gap-1 font-mono text-xs font-semibold text-admin-ink">
                          <span>{estimate.guestId}</span>
                          <CopyButton
                            text={estimate.guestId}
                            tooltipText="Copy ID"
                          />
                        </dd>
                      </>
                    )}
                  </>
                )}
                <dt className="text-muted-foreground">Created</dt>
                <dd className="font-semibold text-admin-ink">
                  {formatDateTime(estimate.createdAt)}
                </dd>
              </dl>
            </CardContent>
          </Card>
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}
