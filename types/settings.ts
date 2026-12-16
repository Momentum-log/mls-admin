/**
 * How the price a customer pays is built from the carrier price (W4).
 * - FIXED_MARKUP: the carrier's percent/fixed commission per stage, then the
 *   minimum threshold safety net. The behaviour before W4.
 * - TARGET_UPLIFT: the customer pays carrier x (1 + target%) in total, VAT
 *   included; the handling fee is what is left after VAT.
 * - NONE: no commission, the customer pays the carrier price plus VAT.
 */
export type CommissionMode = "FIXED_MARKUP" | "TARGET_UPLIFT" | "NONE";

/**
 * The global safety net (`GlobalCommission` row). Its field names differ from
 * a carrier's own thresholds (`minRatePln` here, `minRateThresholdPln` there).
 */
export interface GlobalCommissionSettings {
  id?: string;
  minRatePln: number | null;
  minFlatPln: number | null;
  maxFlatPln?: number | null;
  isEurManual: boolean;
  minRateEur: number | null;
  minFlatEur: number | null;
  maxFlatEur?: number | null;
  /** W4. Missing on servers older than mls-server PR #24. */
  mode?: CommissionMode;
  targetUpliftPercent?: number;
  /** Whether the minimum flat commission applies (FIXED_MARKUP & TARGET_UPLIFT). */
  minThresholdEnabled?: boolean;
  /** Whether the maximum commission cap applies (FIXED_MARKUP & TARGET_UPLIFT). */
  maxCapEnabled?: boolean;
}

export interface RouteCommissionOverrides {
  localMinRatePln: number | null;
  localMinFlatPln: number | null;
  localMaxFlatPln?: number | null;
  isLocalEurManual: boolean;
  localMinRateEur: number | null;
  localMinFlatEur: number | null;
  localMaxFlatEur?: number | null;

  exportMinRatePln: number | null;
  exportMinFlatPln: number | null;
  exportMaxFlatPln?: number | null;
  isExportEurManual: boolean;
  exportMinRateEur: number | null;
  exportMinFlatEur: number | null;
  exportMaxFlatEur?: number | null;

  importMinRatePln: number | null;
  importMinFlatPln: number | null;
  importMaxFlatPln?: number | null;
  isImportEurManual: boolean;
  importMinRateEur: number | null;
  importMinFlatEur: number | null;
  importMaxFlatEur?: number | null;

  // The server names the international route `intl`, unlike the commission
  // stage (`international`). Sending `international*` here saved nothing.
  intlMinRatePln: number | null;
  intlMinFlatPln: number | null;
  intlMaxFlatPln?: number | null;
  isIntlEurManual: boolean;
  intlMinRateEur: number | null;
  intlMinFlatEur: number | null;
  intlMaxFlatEur?: number | null;
}

export interface CarrierCommissionSettings extends RouteCommissionOverrides {
  id?: string;
  carrierId: string;
  minRateThresholdPln: number | null;
  minFlatCommissionPln: number | null;
  maxFlatCommissionPln?: number | null;
  isEurManual: boolean;
  minRateThresholdEur: number | null;
  minFlatCommissionEur: number | null;
  maxFlatCommissionEur?: number | null;
  /** W4 override; null = use the global mode. */
  commissionMode?: CommissionMode | null;
  /** W4 override; null = use the global target. */
  targetUpliftPercent?: number | null;
}

/** `POST /admin/settings/commission/preview` body. */
export interface CommissionPreviewInput {
  carrierPrice: number;
  carrierSlug: string;
  originCountry: string;
  destCountry: string;
  currency: "PLN" | "EUR";
  /** "S" = business customer. */
  customsType?: string;
}

/** What the customer would see, from the same code checkout uses. */
export interface PriceBreakdown {
  carrier: number;
  handlingFee: number;
  net: number;
  vatRate: number;
  vat: number;
  pickupFee: number;
  total: number;
  currency: string;
}

export interface CommissionPreview {
  settings: {
    mode: CommissionMode;
    targetUpliftPercent: number;
    minThresholdEnabled: boolean;
    maxCapEnabled?: boolean;
  };
  commission: number;
  breakdown: PriceBreakdown;
  /** total / carrier - 1, in percent. */
  upliftPercent: number;
  floorApplied?: boolean;
  capApplied?: boolean;
  appliedCap?: number | null;
}

/** DHL eCommerce settings (`GET/PUT /admin/settings/dhl`). */
export interface DhlSettings {
  /** Fee charged for MLS collecting an export parcel, in PLN. */
  firstMileFeePln: number;
  /** Which hub handoff the collections queue pre-selects. */
  hubHandoffDefault: "COURIER" | "SERVICE_POINT";
}

/** Payment reminder emails (`/admin/reminder-settings`). */
export interface ReminderSettings {
  isEnabled: boolean;
  /** Hours before the invoice expires that the reminder is sent (1–24). */
  reminderHoursBefore: number;
}

/** One direction of Momentum's own service; prices in the lane's currency. */
/** What a customer can be charged in. NGN joins once a naira gateway exists. */
/** NGN: a naira-priced lane (server 2026-12-16, Paystack release). */
export type MomentumChargeCurrency = "EUR" | "PLN" | "NGN";

export interface MomentumLane {
  /**
   * What the customer pays in on this lane, whatever their account says.
   * Every price below is in this currency and charged as typed.
   */
  chargeCurrency: MomentumChargeCurrency;
  /** Null = not priced yet; the lane is not quoted. */
  ratePerKg: number | null;
  minChargeableKg: number;
  /** Under the minimum; null = charged as the minimum weight. */
  belowMinimumFlatFee: number | null;
  transitDaysMin: number;
  transitDaysMax: number;
  /** Null = express not sold online ("contact us" note shown instead). */
  expressRatePerKg: number | null;
  expressTransitDaysMin: number;
  expressTransitDaysMax: number;
}

/** Momentum Logistics Nigeria <-> EU-27 prices (`GET/PUT /admin/settings/momentum`). */
export interface MomentumSettings {
  /** Nigeria -> EU. */
  ngToEu: MomentumLane;
  /** EU -> Nigeria. */
  euToNg: MomentumLane;
  /** Naira per 1 EUR, typed by staff. Reference only: equivalents and suggestions. */
  ngnPerEur: number | null;
  /** Złoty per 1 EUR, typed by staff. Reference only, like `ngnPerEur`. */
  plnPerEur: number | null;
  weightStepKg: number;
  /** Above this chargeable weight customers get "Request a quote"; null = no limit. */
  maxQuotableKg: number | null;
  /** Support WhatsApp, international digits (e.g. 2348012345678); null = contact page. */
  whatsappNumber: string | null;
  dimensionalWeight: { enabled: boolean; divisor: number };
}

/** Payment gateway toggles (`GET/PUT /admin/settings/payment-gateways`). */
export interface PaymentGatewaySettings {
  stripeEnabled: boolean;
  payuEnabled: boolean;
  fallbackEnabled: boolean;
  stripeConfigured: boolean;
  payuConfigured: boolean;
}

export type UpdatePaymentGatewaySettingsInput = Partial<
  Pick<PaymentGatewaySettings, "stripeEnabled" | "payuEnabled" | "fallbackEnabled">
>;
