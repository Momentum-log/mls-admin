// Momentum Logistics: component types (documentation). Global: window.MLS.
// Props mirror thekiwidev/mls-client@93d2a4d; styling is provisional pending the redesign.
import type * as React from "react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visual role. Default "primary". */
  variant?: "default" | "primary" | "secondary" | "outline" | "ghost" | "danger";
  /** Default "md". */
  size?: "sm" | "md" | "lg";
  /** "ios" = radius-md corners (default), "full" = pill. */
  rounded?: "ios" | "full";
  /** Disables the button and shows a spinner with "Please wait...". */
  isLoading?: boolean;
}
export declare const Button: React.FC<ButtonProps>;

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Optional label rendered above the input and linked by id. */
  label?: string;
  /** Class names for the wrapper when a label is present. */
  wrapperClassName?: string;
}
export declare const Input: React.ForwardRefExoticComponent<InputProps & React.RefAttributes<HTMLInputElement>>;

export interface PasswordInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Optional label rendered above the field. */
  label?: string;
}
export declare const PasswordInput: React.ForwardRefExoticComponent<PasswordInputProps & React.RefAttributes<HTMLInputElement>>;

export interface SelectOption {
  label: string;
  value: string;
  icon?: React.ReactNode;
}
export interface SelectProps {
  value?: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  /** Default "Select an option". */
  placeholder?: string;
  className?: string;
  label?: string;
  disabled?: boolean;
  /** Adds an accent-insensitive search box ("Lodz" finds "Łódź"). */
  searchable?: boolean;
  /** With searchable, offers `Use "<typed text>"` when nothing matches exactly. */
  allowCustom?: boolean;
}
export declare const Select: React.FC<SelectProps>;

export type ShipmentStatus =
  | "CREATED" | "PAID" | "AWAITING_FULFILLMENT" | "PICKUP_SCHEDULED" | "AWAITING_DROPOFF"
  | "AWAITING_HUB_CONFIRMATION" | "LEG2_PENDING" | "LEG2_CREATED" | "AWAITING_MLS_COLLECTION" | "AT_HUB"
  | "CANCELLED" | "IN_TRANSIT" | "DELIVERED" | "COMPLETED" | "FAILED" | "PAYMENT_FAILED" | "CREATION_FAILED";
export type StatusTone = "info" | "success" | "warning" | "danger" | "neutral" | "pending" | "expired" | "paid";
export interface StatusBadgeProps {
  /** A shipment status, or with kind="invoice" one of PENDING | EXPIRED | PAID. Unknown values title-case. */
  status?: ShipmentStatus | "PENDING" | "EXPIRED" | "PAID" | string;
  /** Default "shipment". */
  kind?: "shipment" | "invoice";
  /** Overrides the derived label. */
  label?: string;
  /** Overrides the derived tone. */
  tone?: StatusTone;
  /** Replaces the derived leading icon (16px, or 12px when small). Every badge has an icon. */
  icon?: React.ReactNode;
  small?: boolean;
  className?: string;
}
export declare const StatusBadge: React.FC<StatusBadgeProps>;

export interface TimelineStep {
  id: string;
  label: string;
  status: "pending" | "current" | "completed";
}
export interface VerticalTimelineProps {
  steps: TimelineStep[];
  className?: string;
}
export declare const VerticalTimeline: React.FC<VerticalTimelineProps>;

export interface ShippingTier {
  /** The server's booking reference; also the selection key. */
  routingRef: string;
  label: string;
  transitDaysMin: number;
  transitDaysMax: number;
  deliveryDescription?: string;
  actualPrice: number;
  /** ISO 4217 code, e.g. "PLN", "EUR". */
  currency: string;
  warnings: string[];
}
export interface CarrierError {
  hasError: boolean;
  details?: string;
}
export interface TierSelectionProps {
  /** Any of the three may be absent; only the ones present render. */
  tiers?: { fastest?: ShippingTier; balanced?: ShippingTier; economy?: ShippingTier };
  /** Distinguishes "no service on this route" from "no bookable tiers". */
  hasRates: boolean;
  errors?: CarrierError[];
  selectedRoutingRef: string | null;
  onSelect: (tier: ShippingTier) => void;
  isLoading: boolean;
  /** Shown as "Go Back" on the empty state. */
  onBack?: () => void;
}
export declare const TierSelection: React.FC<TierSelectionProps>;

export interface MarkerHeadingProps {
  /** Text before the highlighted phrase. */
  children: React.ReactNode;
  /** Phrase that receives the brush stroke. */
  marker: string;
  /** Stroke colour: a token name, hex/rgb or var(). Default "brand-yellow". */
  markerColor?: string;
  /** Which of the three brush strokes. Default 1. */
  brush?: 1 | 2 | 3;
  thickness?: "thin" | "regular" | "bold" | "full";
  /** Heading element. Default "h1". */
  as?: "h1" | "h2" | "h3";
  className?: string;
}
export declare const MarkerHeading: React.FC<MarkerHeadingProps>;

export interface BrushHighlightProps {
  /** The text the stroke sits behind. */
  children: React.ReactNode;
  /** A token name ("brand-yellow", "accent-light"), hex/rgb, or var(). Default "brand-yellow". */
  color?: string;
  /** One of three hand-tuned strokes. Default 1. */
  variant?: 1 | 2 | 3;
  /** thin 0.26em · regular 0.38em (default) · bold 0.54em · full ~1em behind the whole word. */
  thickness?: "thin" | "regular" | "bold" | "full";
  /** Mirror the stroke so the dry tail is on the left. */
  flip?: boolean;
  className?: string;
  style?: React.CSSProperties;
}
export declare const BrushHighlight: React.FC<BrushHighlightProps>;

export interface EyebrowProps {
  children: React.ReactNode;
  className?: string;
}
export declare const Eyebrow: React.FC<EyebrowProps>;

export interface StatTileProps {
  tone: "blue" | "yellow" | "violet";
  /** Icon element shown in the tinted chip (20px). */
  icon: React.ReactNode;
  /** The headline figure, e.g. "150+". */
  value: string;
  label: string;
  sublabel?: string;
  className?: string;
}
export declare const StatTile: React.FC<StatTileProps>;
