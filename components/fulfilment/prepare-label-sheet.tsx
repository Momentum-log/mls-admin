"use client";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { FulfilmentQueueShipment } from "@/types/fulfilment";
import type { AdminShipment } from "@/types/admin-user-resources";
import { BookingDetails } from "./booking-details";
import { ManualLabelForm } from "./manual-label-form";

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
      <SheetContent side="right" className="w-full sm:max-w-xl overflow-y-auto">
        {shipment && (
          <>
            <SheetHeader>
              <SheetTitle>
                Prepare label: {shipment.customTrackingNumber}
              </SheetTitle>
              <SheetDescription>
                Book this on the {shipment.carrier.name} website with the
                details below, then upload the label PDF and the tracking
                number. The customer is emailed the label.
              </SheetDescription>
            </SheetHeader>

            <div className="space-y-4 px-4 pb-8">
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
            </div>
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
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
        {shipment && (
          <>
            <SheetHeader>
              <SheetTitle>
                Replace label: {shipment.customTrackingNumber}
              </SheetTitle>
              <SheetDescription>
                Upload a corrected label PDF or update the carrier tracking
                details. The customer will be emailed the replacement label.
              </SheetDescription>
            </SheetHeader>

            <div className="px-4 pb-8">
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
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
