export type DiscountType = "PERCENTAGE" | "FIXED_AMOUNT";

export interface DiscountRedemptionItem {
  id: string;
  userId: string;
  shipmentId: string;
  invoiceId: string | null;
  discountAmount: number;
  originalTotal: number;
  finalTotal: number;
  currency: string;
  redeemedAt: string;
  shipment?: {
    id: string;
    customTrackingNumber: string;
    paymentStatus: string;
  };
}

export interface DiscountCode {
  id: string;
  code: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: number;
  currency: "PLN" | "EUR" | "NGN" | null;
  includesVat: boolean;
  maxDiscountAmount: number | null;
  minOrderAmount: number | null;
  startsAt: string | null;
  expiresAt: string | null;
  maxTotalUses: number | null;
  maxUsesPerUser: number | null;
  currentUses: number;
  isActive: boolean;
  restrictedUserIds: string[];
  redemptionCount?: number;
  redemptions?: DiscountRedemptionItem[];
  createdAt: string;
  updatedAt: string;
}

export interface UpsertDiscountPayload {
  code: string;
  description?: string | null;
  discountType: DiscountType;
  discountValue: number;
  currency?: "PLN" | "EUR" | "NGN" | null;
  includesVat: boolean;
  maxDiscountAmount?: number | null;
  minOrderAmount?: number | null;
  startsAt?: string | null;
  expiresAt?: string | null;
  maxTotalUses?: number | null;
  maxUsesPerUser?: number | null;
  isActive: boolean;
  restrictedUserIds?: string[];
}
