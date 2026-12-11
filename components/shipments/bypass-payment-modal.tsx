"use client";

import { useState } from "react";
import { Banknote, Check, Info } from "lucide-react";
import { useBypassPayment } from "@/hooks/shipments/use-shipments";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  EMPTY_MANUAL_PAYMENT,
  ManualPaymentFields,
  isManualPaymentValid,
  toBypassPayload,
  type ManualPaymentValue,
} from "@/components/shipments/manual-payment-fields";

interface BypassPaymentModalProps {
  shipmentId: string | null;
  trackingNumber?: string;
  amountLabel?: string;
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Records a payment taken outside the gateway. The server then runs the
 * paid pipeline: invoice PAID, payment recorded, label created, customer
 * emailed. The toast says what happened to the label.
 */
export function BypassPaymentModal({
  shipmentId,
  trackingNumber,
  amountLabel,
  isOpen,
  onClose,
}: BypassPaymentModalProps) {
  const [value, setValue] = useState<ManualPaymentValue>(EMPTY_MANUAL_PAYMENT);
  const { mutate: bypassPayment, isPending } = useBypassPayment();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shipmentId || !isManualPaymentValid(value)) return;

    bypassPayment(
      { shipmentId, data: toBypassPayload(value) },
      {
        onSuccess: () => {
          onClose();
          setValue(EMPTY_MANUAL_PAYMENT);
        },
      },
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[540px]">
        <DialogHeader className="gap-3">
          <div className="inline-flex size-11 items-center justify-center rounded-[14px] bg-success-bg text-success-fg">
            <Banknote className="size-5" />
          </div>
          <div className="space-y-1">
            <DialogTitle className="text-[19px] leading-[26px] font-bold text-admin-ink">
              Record a payment
              {trackingNumber ? (
                <span className="ml-1.5 font-mono text-base font-semibold text-admin-subtle">
                  · {trackingNumber}
                </span>
              ) : null}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Marks the invoice paid and starts fulfilment.
            </DialogDescription>
          </div>
        </DialogHeader>

        <div className="mls-note mls-note-info">
          <Info />
          <span>
            {amountLabel
              ? `Invoice (${amountLabel}) is unpaid. Recording a payment marks it paid and starts fulfilment.`
              : "Marks the invoice paid and starts fulfilment, exactly as a card payment would. The customer gets the payment confirmation."}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <ManualPaymentFields
            value={value}
            onChange={setValue}
            idPrefix="bypass"
          />
          <DialogFooter className="pt-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending || !isManualPaymentValid(value)}
            >
              <Check className="size-4" />
              {isPending ? "Processing…" : "Record payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
