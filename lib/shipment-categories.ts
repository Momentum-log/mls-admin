/**
 * What the customer says is in the parcel, and the DHL customs code each
 * choice is sent as (MLS checklist #6).
 *
 * One dropdown: a category with its own DHL code sends that code; every other
 * category is saved as picked (so the customer and staff see "Local Herbs")
 * but goes to DHL as Other. The server applies the same rule
 * (`src/constants/shipment-categories.ts` in mls-server, and the same list in mls-client), so keep the two lists
 * in step.
 *
 * Codes follow DHL24's dictionary: 9 Other, 11 Sale of goods, 21 Return of
 * goods, 31 Gifts, 32 Samples of goods, 91 Documents. 31 and 91 are
 * business-only, so an individual declaration sends them as 9.
 *
 * @module lib/shipment-categories
 */

export type ShipmentCategoryKey =
  | "documents"
  | "personal_effects"
  | "electronics_gadgets"
  | "fashion_apparel"
  | "beauty_cosmetics"
  | "food_consumables"
  | "medical_healthcare"
  | "industrial_engineering"
  | "automotive"
  | "oil_gas"
  | "commercial_goods"
  | "samples"
  | "other"
  | "machinery"
  | "local_herbs"
  | "gift"
  | "return_goods";

export interface ShipmentCategory {
  key: ShipmentCategoryKey;
  label: string;
  /** The DHL code this category matches, when DHL has one. */
  dhlCode?: string;
}

/** DHL's "Other". */
export const DHL_OTHER_CODE = "9";

const BUSINESS_ONLY_CODES = new Set(["31", "91"]);

export const SHIPMENT_CATEGORIES: readonly ShipmentCategory[] = [
  { key: "documents", label: "Documents", dhlCode: "91" },
  { key: "personal_effects", label: "Personal Effects" },
  { key: "electronics_gadgets", label: "Electronics & Gadgets" },
  { key: "fashion_apparel", label: "Fashion & Apparel" },
  { key: "beauty_cosmetics", label: "Beauty & Cosmetics" },
  { key: "food_consumables", label: "Food & Consumables" },
  { key: "medical_healthcare", label: "Medical & Healthcare" },
  { key: "industrial_engineering", label: "Industrial & Engineering" },
  { key: "automotive", label: "Automotive" },
  { key: "oil_gas", label: "Oil & Gas" },
  { key: "commercial_goods", label: "Commercial Goods", dhlCode: "11" },
  { key: "samples", label: "Samples", dhlCode: "32" },
  { key: "other", label: "Other", dhlCode: "9" },
  { key: "machinery", label: "Machinery" },
  { key: "local_herbs", label: "Local Herbs" },
  { key: "gift", label: "Gift", dhlCode: "31" },
  { key: "return_goods", label: "Return Goods", dhlCode: "21" },
];

const BY_KEY = new Map<string, ShipmentCategory>(
  SHIPMENT_CATEGORIES.map((c) => [c.key, c]),
);

/** Whether `value` is one of the categories. */
export const isShipmentCategory = (
  value: unknown,
): value is ShipmentCategoryKey =>
  typeof value === "string" && BY_KEY.has(value);

/** The DHL code a category is sent as on the given declaration branch. */
export const dhlCodeForCategory = (
  key: ShipmentCategoryKey,
  customsType: "S" | "I",
): string => {
  const code = BY_KEY.get(key)?.dhlCode ?? DHL_OTHER_CODE;
  return customsType === "I" && BUSINESS_ONLY_CODES.has(code)
    ? DHL_OTHER_CODE
    : code;
};

/** DHL24's names for its codes, for shipments saved before categories. */
const LABEL_BY_DHL_CODE: Record<string, string> = {
  "9": "Other",
  "11": "Sale of goods",
  "21": "Return of goods",
  "31": "Gifts",
  "32": "Samples of goods",
  "91": "Documents",
};

/**
 * What a saved declaration says is in the parcel: the customer's category,
 * or for older shipments the name of the DHL code. Null when neither is set.
 */
export const shipmentCategoryLabel = (
  customs:
    | { itemCategory?: unknown; categoryOfItem?: unknown }
    | null
    | undefined,
): string | null => {
  if (!customs) return null;
  if (isShipmentCategory(customs.itemCategory)) {
    return BY_KEY.get(customs.itemCategory)!.label;
  }
  return typeof customs.categoryOfItem === "string"
    ? (LABEL_BY_DHL_CODE[customs.categoryOfItem] ?? null)
    : null;
};

/** "Local Herbs, sent to DHL as Other (9)", for staff booking the parcel. */
export const shipmentCategoryWithCode = (
  customs:
    | { itemCategory?: unknown; categoryOfItem?: unknown }
    | null
    | undefined,
): string | null => {
  const label = shipmentCategoryLabel(customs);
  if (!label) return null;
  const code =
    typeof customs?.categoryOfItem === "string" ? customs.categoryOfItem : null;
  const dhlName = code ? LABEL_BY_DHL_CODE[code] : undefined;
  if (!code || !dhlName || dhlName === label) return label;
  return `${label}, sent to DHL as ${dhlName} (${code})`;
};
