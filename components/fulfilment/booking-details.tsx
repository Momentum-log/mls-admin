"use client";

import { AlertTriangle, FileText, MapPin, Package, User } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import CopyButton from "@/components/ui/copy-button";
import { formatCurrency } from "@/utils/format-currency";
import { formatDateTime } from "@/utils/format-date";
import type { FulfilmentQueueShipment, QueueAddress } from "@/types/fulfilment";
import {
  addressLines,
  extractCustomsItems,
  handoverText,
  packageLine,
} from "./format";
import { shipmentCategoryWithCode } from "@/lib/shipment-categories";

function Field({
  label,
  value,
  copy = true,
}: {
  label: string;
  value: string;
  copy?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <p className="break-words whitespace-pre-line text-sm font-semibold text-admin-ink">
          {value || "—"}
        </p>
      </div>
      {copy && value && <CopyButton text={value} />}
    </div>
  );
}

function AddressFields({
  address,
  fallbackPhone,
  fallbackEmail,
}: {
  address: QueueAddress;
  fallbackPhone?: string | null;
  fallbackEmail?: string | null;
}) {
  const contact = address.contact;
  const street = (address.streetLines ?? []).filter(Boolean).join(", ");
  const fullBlock = addressLines(address).join("\n");

  return (
    <div className="divide-y divide-admin-line-soft">
      {contact?.companyName && (
        <Field label="Company" value={contact.companyName} />
      )}
      <Field label="Name" value={contact?.personName ?? ""} />
      <Field label="Street" value={street} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Postal code" value={address.postalCode ?? ""} />
        <Field label="City" value={address.city ?? ""} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Country" value={address.countryCode ?? ""} />
        {address.stateOrProvinceCode && (
          <Field
            label="State / Province"
            value={address.stateOrProvinceCode}
          />
        )}
      </div>
      <Field
        label="Phone"
        value={contact?.phoneNumber ?? fallbackPhone ?? ""}
      />
      <Field
        label="Email"
        value={contact?.emailAddress ?? fallbackEmail ?? ""}
      />
      <Field label="Full address (copy all)" value={fullBlock} />
    </div>
  );
}

/**
 * Structured, copyable booking details staff need when creating a shipment
 * on an external carrier portal.
 */
export function BookingDetails({
  shipment,
}: {
  shipment: FulfilmentQueueShipment;
}) {
  const from = shipment.customerCollectionAddress ?? shipment.pickupAddress;
  const packages = shipment.packages ?? [];
  const customsItems = extractCustomsItems(shipment.customs);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>
            <FileText className="size-4 text-primary" />
            Booking data
          </CardTitle>
          <span className="text-xs text-muted-foreground">
            Copy into the carrier&apos;s site
          </span>
        </CardHeader>
        <CardContent className="space-y-3">
          {shipment.isMultiLeg && (
            <div className="mls-note mls-note-danger">
              <AlertTriangle />
              <span>
                Routed through the hub: book the first leg to the sorting centre
                (the address under To). Leg 2 is handled in Multi-Leg Ops.
              </span>
            </div>
          )}
          <div className="grid grid-cols-1 gap-x-4 divide-y divide-admin-line-soft sm:grid-cols-2 sm:divide-y-0">
            <Field
              label="MLS tracking #"
              value={shipment.customTrackingNumber}
            />
            <Field label="Carrier" value={shipment.carrier.name} copy={false} />
            <Field
              label="Service quoted"
              value={`${shipment.serviceName} (${shipment.serviceType})`}
            />
            <Field
              label="Handover chosen"
              value={handoverText(shipment.handoverPreference)}
            />
            <Field
              label="Customer paid"
              value={formatCurrency(shipment.currency, shipment.actualPrice)}
              copy={false}
            />
            <Field
              label="Carrier cost quoted"
              value={formatCurrency(shipment.currency, shipment.carrierPrice)}
              copy={false}
            />
            <Field
              label="Paid at"
              value={formatDateTime(shipment.paidAt)}
              copy={false}
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              <MapPin className="size-4 text-primary" />
              From (sender)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <AddressFields
              address={from}
              fallbackPhone={
                shipment.pickupAddress.contact?.phoneNumber ??
                shipment.user.phone
              }
              fallbackEmail={
                shipment.pickupAddress.contact?.emailAddress ??
                shipment.user.email
              }
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              <MapPin className="size-4 text-primary" />
              To (recipient)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <AddressFields address={shipment.dropoffAddress} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            <Package className="size-4 text-primary" />
            Packages ({packages.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {packages.map((pkg, idx) => (
            <div
              key={idx}
              className="border-b border-admin-line-soft pb-2 last:border-b-0 last:pb-0"
            >
              <Field label={`Parcel #${idx + 1}`} value={packageLine(pkg, idx)} />
              <div className="grid grid-cols-2 gap-3">
                {pkg.weight && (
                  <Field
                    label="Weight"
                    value={`${pkg.weight.value} ${pkg.weight.units ?? "KG"}`}
                  />
                )}
                {pkg.dimensions && (
                  <Field
                    label="Dimensions (L × W × H)"
                    value={`${pkg.dimensions.length} x ${pkg.dimensions.width} x ${pkg.dimensions.height} ${pkg.dimensions.units ?? "CM"}`}
                  />
                )}
              </div>
            </div>
          ))}

          {shipmentCategoryWithCode(shipment.customs) && (
            <Field
              label="What's in the parcel"
              value={shipmentCategoryWithCode(shipment.customs) ?? ""}
            />
          )}

          {customsItems.length > 0 ? (
            <div className="space-y-2 border-t border-admin-line-soft pt-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Customs items ({customsItems.length})
              </p>
              {customsItems.map((item, idx) => (
                <div
                  key={idx}
                  className="space-y-1 rounded-xl border border-border bg-muted/40 p-3"
                >
                  <Field label={`Item #${idx + 1}`} value={item.description} />
                  <div className="grid grid-cols-2 gap-2">
                    {item.hsCode && (
                      <Field label="HS code" value={item.hsCode} />
                    )}
                    {item.value && <Field label="Value" value={item.value} />}
                    {item.quantity != null && (
                      <Field label="Quantity" value={String(item.quantity)} />
                    )}
                    {item.origin && (
                      <Field label="Origin" value={item.origin} />
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : shipment.customs &&
            // A staff-created shipment carries only its category, shown above.
            Object.keys(shipment.customs).some(
              (key) => key !== "itemCategory" && key !== "categoryOfItem",
            ) ? (
            <Field
              label="Customs"
              value={JSON.stringify(shipment.customs, null, 2)}
            />
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <User className="size-4 text-primary" />
            Customer account
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-x-4 sm:grid-cols-3">
          <Field label="Name" value={shipment.user.name} />
          <Field label="Email" value={shipment.user.email} />
          <Field label="Customer code" value={shipment.user.userCode} />
        </CardContent>
      </Card>
    </div>
  );
}
