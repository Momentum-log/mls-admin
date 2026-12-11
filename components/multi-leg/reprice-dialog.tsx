"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Eye, GitBranch, Loader2, Scale } from "lucide-react";
import type { RepriceDetails } from "@/types/multi-leg";
import { formatCurrency } from "@/utils/format-currency";

interface RepriceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trackingNumber?: string;
  details: RepriceDetails | null;
  /** Currency of the quoted leg — the 409 body carries figures but no currency. */
  currency: string;
  isLoading: boolean;
  onAccept: () => void;
}

/**
 * The leg-2 re-pricing decision.
 *
 * The server refuses to create leg 2 when its live rate exceeds the quoted
 * price by more than 10%, and hands back both figures. That refusal is a
 * decision for ops, not an error: the customer paid a combined price days ago,
 * and quietly absorbing the difference turns margin into a loss nobody sees.
 *
 * Both numbers and the shortfall are shown, and proceeding is an explicit act.
 */
export default function RepriceDialog({
  open,
  onOpenChange,
  trackingNumber,
  details,
  currency,
  isLoading,
  onAccept,
}: RepriceDialogProps) {
  if (!details) return null;

  const difference = details.livePrice - details.quotedPrice;
  const percent =
    details.quotedPrice > 0 ? (difference / details.quotedPrice) * 100 : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px]">
        <DialogHeader className="gap-3">
          <div className="inline-flex size-11 items-center justify-center rounded-[14px] bg-warning-bg text-warning-fg">
            <Scale className="size-5" />
          </div>
          <div className="space-y-1">
            <DialogTitle className="text-[19px] leading-[26px] font-bold text-admin-ink">
              Leg 2 price moved
              {trackingNumber ? (
                <span className="ml-1.5 font-mono text-base font-semibold text-admin-subtle">
                  · {trackingNumber}
                </span>
              ) : null}
            </DialogTitle>
            <DialogDescription>{details.message}</DialogDescription>
          </div>
        </DialogHeader>

        <div className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[14px] border border-border bg-card p-3.5">
              <p className="text-xs font-semibold text-admin-strong">
                Original quote
              </p>
              <p className="mt-1 text-[22px] leading-7 font-extrabold tabular-nums text-admin-ink">
                {formatCurrency(currency, details.quotedPrice)}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Quoted when customer paid
              </p>
            </div>
            <div className="rounded-[14px] border-2 border-primary bg-admin-tint p-3.5">
              <p className="text-xs font-semibold text-primary">
                Live rate now
              </p>
              <p className="mt-1 text-[22px] leading-7 font-extrabold tabular-nums text-admin-ink">
                {formatCurrency(currency, details.livePrice)}
              </p>
              <p className="mt-0.5 text-xs text-admin-subtle">
                Carrier cost for leg 2 today
              </p>
            </div>
          </div>

          <div className="mls-note mls-note-danger justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-4 shrink-0" />
              <span>Absorbed by MLS</span>
            </div>
            <span className="font-bold tabular-nums">
              {formatCurrency(currency, difference)} ({percent.toFixed(1)}%)
            </span>
          </div>

          <div className="mls-note mls-note-cust">
            <Eye />
            <span>
              <strong>Customer sees:</strong> no price change either way.
              Tracking moves to &ldquo;In transit&rdquo; once leg 2 is created.
            </span>
          </div>
        </div>

        <DialogFooter className="pt-1">
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button variant="destructive" onClick={onAccept} disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <GitBranch className="size-4" />
            )}
            Create leg 2 at {formatCurrency(currency, details.livePrice)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
