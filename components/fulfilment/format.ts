import type { HandoverPreference, QueueAddress, QueuePackage } from "@/types/fulfilment";

export function addressLines(a: QueueAddress | null | undefined): string[] {
  if (!a) return [];
  return [
    a.contact?.companyName,
    a.contact?.personName,
    ...(a.streetLines ?? []),
    [a.postalCode, a.city].filter(Boolean).join(" "),
    [a.stateOrProvinceCode, a.countryCode].filter(Boolean).join(" "),
  ].filter((line): line is string => Boolean(line && line.trim()));
}

export function packageLine(p: QueuePackage, index: number): string {
  const weight = p.weight ? `${p.weight.value} ${p.weight.units ?? "KG"}` : "weight ?";
  const dims = p.dimensions
    ? `${p.dimensions.length} x ${p.dimensions.width} x ${p.dimensions.height} ${p.dimensions.units ?? "CM"}`
    : "no dimensions";
  return `#${index + 1}: ${weight}, ${dims}`;
}

export function handoverText(h: HandoverPreference | null): string {
  if (!h) return "Not chosen. Ask the customer, or book a drop-off.";
  const base =
    h.method === "DROPOFF"
      ? "Customer will drop the parcel off"
      : `Courier pickup on ${h.pickupDate}, ready ${h.readyTime} to ${h.closeTime}`;
  return h.notes?.trim() ? `${base}\nNotes: ${h.notes.trim()}` : base;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export interface FormattedCustomsItem {
  description: string;
  hsCode?: string;
  quantity?: number;
  value?: string;
  origin?: string;
}

/** Extracts readable customs line items from raw customs JSON when possible. */
export function extractCustomsItems(
  customs: Record<string, unknown> | null | undefined,
): FormattedCustomsItem[] {
  if (!customs) return [];
  const rawList =
    (Array.isArray(customs.commodities) ? customs.commodities : null) ??
    (Array.isArray(customs.items) ? customs.items : null);
  if (!rawList) return [];

  return rawList
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => {
      const val = item.customsValue as { amount?: number; currency?: string } | number | undefined;
      const valueStr =
        typeof val === "object" && val !== null && val.amount != null
          ? `${val.amount} ${val.currency ?? ""}`.trim()
          : typeof val === "number"
            ? String(val)
            : typeof item.unitValue === "number"
              ? String(item.unitValue)
              : undefined;
      return {
        description: String(item.description ?? item.name ?? "Item"),
        hsCode: item.harmonizedCode
          ? String(item.harmonizedCode)
          : item.hsCode
            ? String(item.hsCode)
            : undefined,
        quantity: typeof item.quantity === "number" ? item.quantity : undefined,
        value: valueStr,
        origin: item.countryOfManufacture
          ? String(item.countryOfManufacture)
          : item.originCountry
            ? String(item.originCountry)
            : undefined,
      };
    });
}

export function waitingText(hours: number): string {
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`;
  if (hours < 48) return `${Math.round(hours)} h`;
  return `${Math.round(hours / 24)} days`;
}

/** Reads a File as bare base64 (no data: prefix). */
export function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.onerror = () => reject(reader.error ?? new Error("Could not read the file"));
    reader.readAsDataURL(file);
  });
}
