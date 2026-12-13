/**
 * Types for user-scoped resource endpoints.
 * These match the actual response shapes from:
 * - GET /api/admin/shipments?userId=...
 * - GET /api/admin/leads?userId=...
 *
 * The API wraps results in a `data` array (not `shipments`/`leads`).
 */

// ─── Shipments ───────────────────────────────────────────────────────────────

/** Address shape returned by the admin shipment endpoint. */
export interface AdminShipmentAddress {
  city: string;
  postalCode: string;
  countryCode: string;
  residential: boolean;
  streetLines: string[];
  stateOrProvinceCode: string;
  contact?: {
    personName: string;
    companyName?: string;
    phoneNumber?: string;
  };
}

/** A single shipment returned by `GET /api/admin/shipments`. */
export interface AdminShipment {
  id: string;
  customTrackingNumber: string;
  estimateId?: string; // Link to the source estimate (if converted)
  carrierTrackingNumber?: string;
  /** Carrier's own tracking page, given by staff with a manual label. */
  carrierTrackingUrl?: string | null;
  pickupAddress: AdminShipmentAddress;
  dropoffAddress: AdminShipmentAddress;
  weight: { units: string; value: number };
  dimensions: { units: string; width: number; height: number; length: number };
  carrierPrice: number;
  actualPrice: number;
  serviceType: string;
  serviceName: string;
  currency: string;
  paymentStatus: string;
  shipmentStatus: string;
  labelUrl?: string;
  labelSource?: "CARRIER_API" | "ADMIN_UPLOAD" | null;
  labelStorageKey?: string | null;
  fulfilmentMode?: "AUTOMATIC" | "MANUAL" | null;
  fulfillmentType?: "PICKUP" | "DROPOFF" | null;
  scheduledPickupDate?: string | null;
  pickupReadyTime?: string | null;
  pickupCloseTime?: string | null;
  pickupConfirmationCode?: string | null;
  manualOverride: boolean;
  trackingSyncEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    userCode: string;
  };
  carrier: {
    id?: string;
    name: string;
    slug?: string;
  };
}

/** Paginated response from `GET /api/admin/shipments`. */
export interface AdminShipmentListResponse {
  data: AdminShipment[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// ─── Leads / Estimates ───────────────────────────────────────────────────────

/** Location shape returned by the admin leads endpoint. */
export interface AdminLeadLocation {
  city: string;
  postalCode: string;
  countryCode: string;
  residential?: boolean;
  streetLines: string[];
  stateOrProvinceCode: string;
}

/** A single rate from an estimate. */
export interface AdminLeadRate {
  carrier: string;
  currency: string;
  actualPrice: number;
  carrierPrice: number;
  serviceName: string;
  serviceType: string;
  deliveryDescription?: string;
  warnings?: string[];
}

/** One carrier leg of an option the customer was shown. */
export interface AdminQuoteOptionLeg {
  sequence: number;
  carrier: string;
  carrierCode: string;
  service: string;
  serviceType: string;
  /** ISO country the leg starts in; null when unknown. */
  fromCountry: string | null;
  toCountry: string | null;
  transitDays: { min: number; max: number };
  carrierPrice: number;
  /** Our commission on this leg. */
  markup: number;
  net: number;
  vat: number | null;
  total: number | null;
  currency: string;
  fulfillmentMode?: string;
}

/** The Momentum sorting centre a hub journey passes through. */
export interface AdminHubCentre {
  code: string;
  name: string;
  city: string;
  countryCode: string;
}

/**
 * An option exactly as the customer saw it: Express, Economy or Ground, or
 * Fastest and Balanced on leads quoted before the tiers were renamed.
 */
export interface AdminQuoteOption {
  tier: "express" | "economy" | "ground" | "fastest" | "balanced";
  label: string;
  routingRef: string;
  kind: "direct" | "hub";
  /** The centre between the legs, on hub options when known. */
  via?: AdminHubCentre;
  legs: AdminQuoteOptionLeg[];
  transitDays: { min: number; max: number };
  carrierPrice: number;
  markup: number;
  net: number;
  vatRatePercent: number | null;
  vat: number | null;
  total: number;
  currency: string;
  shownToClient: true;
}

/** A route that was priced but not shown to the customer, with why. */
export interface AdminUnusedRoute {
  routingRef: string;
  kind: "direct" | "hub";
  via?: AdminHubCentre;
  legs: AdminQuoteOptionLeg[];
  /** The carrier's own span for the whole journey, hub handling included. */
  transitDays: { min: number; max: number };
  carrierPrice: number;
  markup: number;
  net: number;
  total: number | null;
  currency: string;
  /** Plain-language reason it was not offered. */
  reason: string;
  shownToClient: false;
}

/** A single lead (estimate) returned by `GET /api/admin/leads`. */
export interface AdminLead {
  id: string;
  pickupLocation: AdminLeadLocation;
  dropoffLocation: AdminLeadLocation;
  weight: { units: string; value: number };
  dimensions: { units: string; width: number; height: number; length: number };
  rates: AdminLeadRate[];
  actualPrice: number | null;
  errors: string | null;
  email: string | null;
  phone: string | null;
  fullPayload: unknown;
  fullResponse: unknown;
  /** Every option the customer was shown, leg by leg. Older servers omit it. */
  quoteOptions?: AdminQuoteOption[];
  /** Routes priced but not shown, with why. Empty or absent on older leads. */
  unusedRoutes?: AdminUnusedRoute[];
  converted: boolean;
  userId: string | null;
  guestId: string | null;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    userCode: string;
  };
}

/** Paginated response from `GET /api/admin/leads`. */
export interface AdminLeadListResponse {
  data: AdminLead[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
