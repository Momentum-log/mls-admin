"use client";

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
        <p className="text-sm whitespace-pre-line break-words">
          {value || "—"}
        </p>
      </div>
      {copy && value && <CopyButton text={value} />}
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border p-4 space-y-1">
      <h3 className="text-sm font-bold">{title}</h3>
      {children}
    </section>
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
    <>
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
          <Field label="State / Province" value={address.stateOrProvinceCode} />
        )}
      </div>
      <Field label="Phone" value={contact?.phoneNumber ?? fallbackPhone ?? ""} />
      <Field label="Email" value={contact?.emailAddress ?? fallbackEmail ?? ""} />
      <Field label="Full address (copy all)" value={fullBlock} />
    </>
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
    <>
      <Section title="Service">
        <Field label="MLS tracking #" value={shipment.customTrackingNumber} />
        <Field label="Carrier" value={shipment.carrier.name} copy={false} />
        <Field
          label="Service quoted"
          value={`${shipment.serviceName} (${shipment.serviceType})`}
        />
        <Field
          label="Handover the customer chose"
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
        {shipment.isMultiLeg && (
          <p className="text-xs text-destructive font-medium pt-1">
            Routed through the hub: book the first leg to the sorting centre
            (the address under To). Leg 2 is handled in Multi-Leg Ops.
          </p>
        )}
      </Section>

      <Section title="From (sender)">
        <AddressFields
          address={from}
          fallbackPhone={shipment.pickupAddress.contact?.phoneNumber ?? shipment.user.phone}
          fallbackEmail={shipment.pickupAddress.contact?.emailAddress ?? shipment.user.email}
        />
      </Section>

      <Section title="To (recipient)">
        <AddressFields address={shipment.dropoffAddress} />
      </Section>

      <Section title={`Packages (${packages.length})`}>
        {packages.map((pkg, idx) => (
          <div key={idx} className="border-b last:border-b-0 pb-2 last:pb-0">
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
        {customsItems.length > 0 ? (
          <div className="pt-2 border-t space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Customs items ({customsItems.length})
            </p>
            {customsItems.map((item, idx) => (
              <div key={idx} className="rounded-md bg-muted/40 p-2.5 space-y-1">
                <Field label={`Item #${idx + 1}`} value={item.description} />
                <div className="grid grid-cols-2 gap-2">
                  {item.hsCode && <Field label="HS code" value={item.hsCode} />}
                  {item.value && <Field label="Value" value={item.value} />}
                  {item.quantity != null && (
                    <Field label="Quantity" value={String(item.quantity)} />
                  )}
                  {item.origin && <Field label="Origin" value={item.origin} />}
                </div>
              </div>
            ))}
          </div>
        ) : shipment.customs ? (
          <Field
            label="Customs"
            value={JSON.stringify(shipment.customs, null, 2)}
          />
        ) : null}
      </Section>

      <Section title="Customer account">
        <Field label="Name" value={shipment.user.name} />
        <Field label="Email" value={shipment.user.email} />
        <Field label="Customer code" value={shipment.user.userCode} />
      </Section>
    </>
  );
}
