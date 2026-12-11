"use client";

import { Banknote, Building2, FileText, Percent } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { BypassPaymentPayload, ManualPaymentMethod } from "@/types/shipment";

export const MANUAL_PAYMENT_METHODS: {
  value: ManualPaymentMethod;
  label: string;
  description: string;
}[] = [
  {
    value: "BANK_TRANSFER",
    label: "Bank transfer",
    description: "Money arrived in the company account",
  },
  {
    value: "CASH",
    label: "Cash",
    description: "Paid at the office",
  },
  {
    value: "ON_ACCOUNT",
    label: "On account",
    description: "Business customer, invoiced later",
  },
  {
    value: "WAIVED",
    label: "Waived",
    description: "No charge (goodwill, replacement); notes required",
  },
];

const METHOD_ICONS: Record<
  ManualPaymentMethod,
  React.ComponentType<{ className?: string }>
> = {
  BANK_TRANSFER: Building2,
  CASH: Banknote,
  ON_ACCOUNT: FileText,
  WAIVED: Percent,
};

export interface ManualPaymentValue {
  method: ManualPaymentMethod;
  reference: string;
  notes: string;
}

export const EMPTY_MANUAL_PAYMENT: ManualPaymentValue = {
  method: "BANK_TRANSFER",
  reference: "",
  notes: "",
};

/** True when the form can be sent: a reference, and notes when waived. */
export function isManualPaymentValid(value: ManualPaymentValue): boolean {
  if (!value.reference.trim()) return false;
  return value.method !== "WAIVED" || !!value.notes.trim();
}

/** The payload the bypass endpoint takes. */
export function toBypassPayload(value: ManualPaymentValue): BypassPaymentPayload {
  const reference = value.reference.trim();
  return {
    method: value.method,
    reference,
    // Older servers only read this name; PR #24 accepts either.
    manualTransactionId: reference,
    notes: value.notes.trim() || undefined,
  };
}

interface ManualPaymentFieldsProps {
  value: ManualPaymentValue;
  onChange: (value: ManualPaymentValue) => void;
  idPrefix: string;
}

/**
 * Method, reference and notes for a payment staff record by hand. Used by
 * the shipment bypass and by "Create & bypass" on the new-shipment page.
 */
export function ManualPaymentFields({
  value,
  onChange,
  idPrefix,
}: ManualPaymentFieldsProps) {
  const notesRequired = value.method === "WAIVED";
  const selectedMeta = MANUAL_PAYMENT_METHODS.find(
    (m) => m.value === value.method,
  );

  return (
    <div className="space-y-4">
      <fieldset className="space-y-2 border-0 p-0">
        <legend className="text-[13px] font-semibold text-admin-strong">
          Method
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {MANUAL_PAYMENT_METHODS.map((m) => {
            const Icon = METHOD_ICONS[m.value];
            const active = value.method === m.value;
            return (
              <button
                key={m.value}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ ...value, method: m.value })}
                className={cn(
                  "flex h-11 items-center gap-2 rounded-xl border bg-card px-3 text-left text-sm font-semibold transition-colors",
                  active
                    ? "border-2 border-primary bg-admin-tint text-primary"
                    : "border-border text-admin-strong hover:bg-muted/60",
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span className="truncate">{m.label}</span>
              </button>
            );
          })}
        </div>
        {selectedMeta && (
          <p className="text-xs text-muted-foreground">
            {selectedMeta.description}
          </p>
        )}
      </fieldset>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-reference`} className="text-[13px] font-semibold text-admin-strong">
          Reference <span className="text-danger">*</span>
        </Label>
        <Input
          id={`${idPrefix}-reference`}
          required
          value={value.reference}
          onChange={(e) => onChange({ ...value, reference: e.target.value })}
          placeholder={
            value.method === "WAIVED"
              ? "GOODWILL-2026-11"
              : "Transfer or receipt reference"
          }
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-notes`} className="text-[13px] font-semibold text-admin-strong">
          Notes{" "}
          <span className={notesRequired ? "text-danger" : "font-normal text-muted-foreground"}>
            {notesRequired ? "(required when waived)" : "(optional)"}
          </span>
        </Label>
        <Textarea
          id={`${idPrefix}-notes`}
          required={notesRequired}
          rows={3}
          value={value.notes}
          onChange={(e) => onChange({ ...value, notes: e.target.value })}
          placeholder={
            notesRequired ? "Why is this payment waived?" : "Internal notes"
          }
        />
      </div>
    </div>
  );
}
