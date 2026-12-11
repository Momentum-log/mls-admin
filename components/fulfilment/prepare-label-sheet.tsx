"use client";

import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { FulfilmentQueueShipment } from "@/types/fulfilment";
import type { AdminShipment } from "@/types/admin-user-resources";
import { BookingDetails } from "./booking-details";
import { ManualLabelForm } from "./manual-label-form";
import { waitingText } from "./format";

interface Props {
  shipment: FulfilmentQueueShipment | null;
  onOpenChange: (open: boolean) => void;
}

/**
 * Everything staff need to book one shipment on the carrier's own website,
 * each value with a copy button, and the form to upload the label afterwards.
 */
export function PrepareLabelSheet({ shipment, onOpenChange }: Props) {
  return (
    <Sheet open={!!shipment} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-[760px]">
        {shipment && (
          <>
            <SheetHeader>
              <div className="space-y-1 pr-8">
                <span className="mls-eyebrow">
                  Prepare label · {shipment.carrier.name} · waiting{" "}
                  {waitingText(shipment.hoursWaiting)}
                </span>
                <SheetTitle className="font-mono text-xl font-bold text-admin-ink">
                  {shipment.customTrackingNumber}
                </SheetTitle>
                <SheetDescription>
                  Book this on the {shipment.carrier.name} website with the
                  details below, then upload the label PDF and tracking number.
                </SheetDescription>
              </div>
            </SheetHeader>

            <SheetBody>
              <BookingDetails shipment={shipment} />
              <ManualLabelForm
                key={shipment.id}
                shipmentId={shipment.id}
                customTrackingNumber={shipment.customTrackingNumber}
                carrierName={shipment.carrier.name}
                carrierSlug={shipment.carrier.slug}
                serviceName={shipment.serviceName}
                defaults={{
                  handover: shipment.handoverPreference?.method ?? "DROPOFF",
                  pickupDate: shipment.handoverPreference?.pickupDate ?? "",
                  pickupReadyTime: shipment.handoverPreference?.readyTime ?? "",
                  pickupCloseTime: shipment.handoverPreference?.closeTime ?? "",
                }}
                onDone={() => onOpenChange(false)}
              />
            </SheetBody>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

/**
 * Sheet opened from Shipment Detail to replace an already-uploaded manual label
 * while the shipment is still in PICKUP_SCHEDULED or AWAITING_DROPOFF.
 */
export function ReplaceLabelSheet({
  shipment,
  open,
  onOpenChange,
}: {
  shipment: AdminShipment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={open && !!shipment} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-[620px]">
        {shipment && (
          <>
            <SheetHeader>
              <div className="space-y-1 pr-8">
                <span className="mls-eyebrow">
                  Replace label · {shipment.carrier.name}
                </span>
                <SheetTitle className="font-mono text-xl font-bold text-admin-ink">
                  {shipment.customTrackingNumber}
                </SheetTitle>
                <SheetDescription>
                  Upload a corrected label PDF or update the carrier tracking
                  details. The customer will be emailed the replacement label.
                </SheetDescription>
              </div>
            </SheetHeader>

            <SheetBody>
              <ManualLabelForm
                key={shipment.id}
                shipmentId={shipment.id}
                customTrackingNumber={shipment.customTrackingNumber}
                carrierName={shipment.carrier.name}
                carrierSlug={shipment.carrier.slug}
                serviceName={shipment.serviceName}
                isReplacement
                defaults={{
                  carrierTrackingNumber: shipment.carrierTrackingNumber,
                  carrierTrackingUrl: shipment.carrierTrackingUrl,
                  handover:
                    shipment.fulfillmentType === "PICKUP" ||
                    shipment.shipmentStatus === "PICKUP_SCHEDULED"
                      ? "PICKUP"
                      : "DROPOFF",
                  pickupDate: shipment.scheduledPickupDate
                    ? shipment.scheduledPickupDate.slice(0, 10)
                    : "",
                  pickupReadyTime: shipment.pickupReadyTime ?? "",
                  pickupCloseTime: shipment.pickupCloseTime ?? "",
                  pickupConfirmationCode: shipment.pickupConfirmationCode ?? "",
                }}
                onDone={() => onOpenChange(false)}
              />
            </SheetBody>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
