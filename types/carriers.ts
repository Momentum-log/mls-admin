import type { CarrierCommissionSettings } from "@/types/settings";

export type CommissionType = "PERCENT" | "FIXED";
export type CommissionCurrency = "PLN" | "EUR";

/** A single commission configuration. */
export interface Commission {
  type: CommissionType;
  /**
   * For PERCENT: 0.15 = 15%
   * For FIXED: 15.00 = 15.00 (Currency)
   */
  value: number;
  /** Required if type is FIXED. */
  currency?: CommissionCurrency;
}

export interface CarrierRouteRule {
  id?: string;
  /** "ANY", "EU", "NON_EU", or a 2-letter ISO country code (e.g. "PL", "NG", "US"). */
  origin: string;
  /** "ANY", "EU", "NON_EU", or a 2-letter ISO country code. */
  destination: string;
  /** True = applies in both directions (origin <-> destination). */
  bidirectional?: boolean;
  /** EXCLUDE = skip carrier & fall back to others; ALLOW = restrict to matching routes. */
  action: "EXCLUDE" | "ALLOW";
  note?: string;
}

export interface CarrierRoutingRules {
  allowedOrigins?: string[] | "ALL";
  excludedOrigins?: string[];
  allowedDestinations?: string[] | "ALL";
  excludedDestinations?: string[];
  excludedCountries?: string[];
  routeRules?: CarrierRouteRule[];
}

/**
 * Carrier object as returned by the API.
 * API keys/secrets are masked in the response.
 */
export interface Carrier {
  id: string;
  name: string;
  /** Programmatic slug for backend adapter routing (e.g. "fedex") */
  slug: string;
  baseUrl?: string;
  /** Masked API key (e.g. "sk_live_...4321") */
  apiKey?: string;
  /** Masked API secret */
  apiSecret?: string;
  isActive: boolean;
  /** Configurable country/route allowlists and exceptions. */
  routingRules?: CarrierRoutingRules | null;
  /** Built-in adapter defaults for display and reset. */
  defaultRoutingRules?: CarrierRoutingRules;
  /**
   * False when the server lacks this carrier's credentials (DPD without its
   * DPD_* env). Such a carrier never quotes, even when active.
   */
  isConfigured?: boolean;
  /**
   * MANUAL: paid shipments wait in "Labels to prepare" for staff to book the
   * label on the carrier's site, instead of calling the carrier API.
   */
  fulfilmentMode?: FulfilmentMode;

  // Commission configuration per stage
  localCommission: Commission;
  exportCommission: Commission;
  importCommission: Commission;
  internationalCommission: Commission;

  createdAt: string;
  updatedAt: string;
}

/** Payload for creating a new carrier. */
export interface CreateCarrierPayload {
  name: string;
  slug: string;
  baseUrl?: string;
  apiKey?: string;
  apiSecret?: string;
  isActive?: boolean;
}

/** Payload for updating a carrier profile. */
export interface UpdateCarrierPayload {
  name?: string;
  slug?: string;
  baseUrl?: string;
  apiKey?: string;
  apiSecret?: string;
  isActive?: boolean;
  fulfilmentMode?: FulfilmentMode;
}

export type FulfilmentMode = "AUTOMATIC" | "MANUAL";

/** Result of setting one mode on several carriers at once. */
export interface BulkFulfilmentModeResult {
  mode: FulfilmentMode;
  updated: { id: string; slug: string; name: string }[];
  /** Momentum, when asked to go automatic: it is always manual. */
  skipped: { id: string; slug: string; name: string; reason: string }[];
}

/** Payload for updating commissions (CL02 logic enforced by backend). */
export interface UpdateCommissionsPayload {
  local: Commission;
  export: Commission;
  import: Commission;
  international: Commission;
}

/**
 * One-step carrier save (`PUT /admin/carriers/update-carrier-settings/:id`).
 * Send at least one part.
 */
export interface SaveCarrierSettingsPayload {
  profile?: UpdateCarrierPayload;
  commissions?: UpdateCommissionsPayload;
  thresholds?: Partial<CarrierCommissionSettings>;
  routingRules?: CarrierRoutingRules | null;
}

/**
 * One weight band of one service on one lane of a carrier's rate card
 * (`/admin/carriers/rate-card/:slug`). Prices a parcel above the previous
 * band's `maxWeightKg` and up to this one, net of VAT.
 */
export interface RateCardRow {
  originCountry: string;
  destCountry: string;
  serviceCode: string;
  serviceName: string;
  maxWeightKg: number;
  priceNet: number;
  currency: CommissionCurrency;
  transitDaysMin?: number;
  transitDaysMax?: number;
}
