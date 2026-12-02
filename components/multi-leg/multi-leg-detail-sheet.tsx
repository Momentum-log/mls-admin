"use client";

import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import CopyButton from "@/components/ui/copy-button";
import {
  Loader2,
  ExternalLink,
  Warehouse,
  Printer,
  User as UserIcon,
} from "lucide-react";
import { useMultiLegShipment } from "@/hooks/admin/use-multi-leg";
import type { ShipmentLeg } from "@/types/multi-leg";
import { getShipmentStatusMeta } from "@/lib/shipment-status";
import { formatCurrency } from "@/utils/format-currency";
import { formatDateTime } from "@/utils/format-date";
import { getLabelLinkProps } from "@/utils/label-link";

interface MultiLegDetailSheetProps {
  shipmentId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Renders one leg. Leg 2's label is centre-printed and flagged as such. */
function LegCard({ leg }: { leg: ShipmentLeg }) {
  const isFeeder = leg.sequence === 1;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Badge variant={isFeeder ? "info" : "violet"}>
            Leg {leg.sequence}
          </Badge>
          <span className="text-sm font-bold text-admin-ink">
            {isFeeder ? "Customer → Hub" : "Hub → Destination"}
          </span>
        </div>
        {leg.isManualEntry && <Badge variant="neutral">Manual entry</Badge>}
      </CardHeader>

      <CardContent className="space-y-3">
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Carrier</dt>
            <dd className="font-semibold text-admin-ink">{leg.carrierCode}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Service</dt>
            <dd className="font-semibold text-admin-ink">{leg.serviceName}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Quoted price</dt>
            <dd className="font-semibold tabular-nums text-admin-ink">
              {formatCurrency(leg.currency, leg.quotedPrice)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Created</dt>
            <dd className="font-medium text-admin-strong">
              {formatDateTime(leg.createdAt)}
            </dd>
          </div>
        </dl>

        {leg.trackingNumber ? (
          <div className="flex items-center justify-between border-t border-admin-line-soft pt-3 text-sm">
            <span className="text-muted-foreground">Carrier tracking</span>
            <div className="flex items-center gap-1">
              <span className="font-mono text-xs font-semibold text-admin-ink">
                {leg.trackingNumber}
              </span>
              <CopyButton text={leg.trackingNumber} tooltipText="Copy" />
            </div>
          </div>
        ) : (
          <p className="border-t border-admin-line-soft pt-3 text-xs italic text-muted-foreground">
            Not yet created.
          </p>
        )}

        {leg.status && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Carrier status</span>
            <span className="text-xs font-medium text-admin-strong">
              {leg.status}
            </span>
          </div>
        )}

        {leg.labelUrl && (
          <div className="space-y-2.5 border-t border-admin-line-soft pt-3">
            {!isFeeder && (
              <div className="mls-note mls-note-warn">
                <Printer />
                <span>
                  Printed at the sorting centre. Never send this to the customer
                  — they already hold leg 1&apos;s label, and a parcel carrying
                  two barcodes fails physically.
                </span>
              </div>
            )}
            <Button variant="outline" size="sm" className="w-full" asChild>
              <a
                {...getLabelLinkProps(
                  leg.labelUrl,
                  `${leg.trackingNumber ?? leg.id}-LEG-${leg.sequence}`,
                )}
              >
                <ExternalLink className="size-3.5" />
                View Leg {leg.sequence} label
              </a>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Detail view for a hub-routed shipment, showing both legs.
 */
export default function MultiLegDetailSheet({
  shipmentId,
  open,
  onOpenChange,
}: MultiLegDetailSheetProps) {
  const { data: shipment, isLoading } = useMultiLegShipment(
    shipmentId ?? undefined,
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right">
        <SheetHeader>
          <div className="space-y-1.5 pr-8">
            <span className="mls-eyebrow">Hub-routed shipment</span>
            <SheetTitle className="flex items-center gap-2 font-mono text-xl font-bold text-admin-ink">
              <Warehouse className="size-5 text-primary" />
              {shipment?.customTrackingNumber ?? "…"}
            </SheetTitle>
            <SheetDescription className="sr-only">
              Multi-leg details for {shipment?.customTrackingNumber ?? ""}
            </SheetDescription>
            {shipment && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <StatusBadge status={shipment.shipmentStatus} small />
                {shipment.paymentStatus && (
                  <StatusBadge
                    status={shipment.paymentStatus}
                    kind="payment"
                    variant="soft"
                    small
                  />
                )}
              </div>
            )}
          </div>
        </SheetHeader>

        {isLoading || !shipment ? (
          <div className="flex h-[50vh] items-center justify-center">
            <Loader2 className="size-6 animate-spin text-primary" />
          </div>
        ) : (
          <SheetBody>
            <p className="text-sm text-muted-foreground">
              {getShipmentStatusMeta(shipment.shipmentStatus).description}
            </p>

            <Card>
              <CardHeader>
                <CardTitle>
                  <UserIcon className="size-4 text-primary" />
                  Customer
                </CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                  <dt className="text-muted-foreground">Name</dt>
                  <dd className="font-semibold text-admin-ink">
                    {shipment.customer?.name}
                  </dd>
                  <dt className="text-muted-foreground">Email</dt>
                  <dd className="flex items-center gap-1 font-medium text-admin-strong">
                    <span className="truncate">{shipment.customer?.email}</span>
                    {shipment.customer?.email && (
                      <CopyButton
                        text={shipment.customer.email}
                        tooltipText="Copy"
                      />
                    )}
                  </dd>
                  {shipment.actualPrice !== undefined && (
                    <>
                      <dt className="text-muted-foreground">
                        Customer paid (both legs)
                      </dt>
                      <dd className="font-bold tabular-nums text-admin-ink">
                        {formatCurrency(
                          shipment.currency ?? "PLN",
                          shipment.actualPrice,
                        )}
                      </dd>
                    </>
                  )}
                </dl>
              </CardContent>
            </Card>

            <div className="space-y-3">
              {shipment.legs
                ?.slice()
                .sort((a, b) => a.sequence - b.sequence)
                .map((leg) => <LegCard key={leg.id} leg={leg} />)}
            </div>
          </SheetBody>
        )}
      </SheetContent>
    </Sheet>
  );
}
