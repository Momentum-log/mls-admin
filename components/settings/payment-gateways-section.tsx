"use client";

import React, { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Can } from "@/components/auth/can";
import {
  usePaymentGatewaySettings,
  useUpdatePaymentGatewaySettings,
} from "@/hooks/settings/use-settings";
import type { PaymentGatewaySettings } from "@/types/settings";

function PaymentGatewaysForm({ initial }: { initial: PaymentGatewaySettings }) {
  const [stripeEnabled, setStripeEnabled] = useState(initial.stripeEnabled);
  const [payuEnabled, setPayuEnabled] = useState(initial.payuEnabled);
  const [fallbackEnabled, setFallbackEnabled] = useState(initial.fallbackEnabled);
  const { mutate, isPending } = useUpdatePaymentGatewaySettings();

  const dirty =
    stripeEnabled !== initial.stripeEnabled ||
    payuEnabled !== initial.payuEnabled ||
    fallbackEnabled !== initial.fallbackEnabled;

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutate({ stripeEnabled, payuEnabled, fallbackEnabled });
  };

  return (
    <Can do="staff:write" fallback="disable">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="divide-y divide-border rounded-lg border border-border">
          <div className="flex items-center justify-between gap-4 p-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Label htmlFor="gateway-stripe" className="text-sm font-medium">
                  Stripe (Cards, BLIK, P24)
                </Label>
                <Badge
                  variant={initial.stripeConfigured ? "secondary" : "destructive"}
                  className="text-[11px]"
                >
                  {initial.stripeConfigured ? "Configured" : "Keys missing"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Supports PLN and EUR checkout sessions.
              </p>
            </div>
            <Switch
              id="gateway-stripe"
              checked={stripeEnabled}
              onCheckedChange={setStripeEnabled}
              disabled={isPending}
            />
          </div>

          <div className="flex items-center justify-between gap-4 p-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Label htmlFor="gateway-payu" className="text-sm font-medium">
                  PayU Poland
                </Label>
                <Badge
                  variant={initial.payuConfigured ? "secondary" : "destructive"}
                  className="text-[11px]"
                >
                  {initial.payuConfigured ? "Configured" : "Keys missing"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Supports PLN checkout sessions (disabled automatically for EUR).
              </p>
            </div>
            <Switch
              id="gateway-payu"
              checked={payuEnabled}
              onCheckedChange={setPayuEnabled}
              disabled={isPending}
            />
          </div>

          <div className="flex items-center justify-between gap-4 p-4">
            <div className="space-y-1">
              <Label htmlFor="gateway-fallback" className="text-sm font-medium">
                Automatic failover
              </Label>
              <p className="text-xs text-muted-foreground">
                If the customer&apos;s preferred gateway fails to initialize,
                automatically try the other enabled gateway (when currency allows).
              </p>
            </div>
            <Switch
              id="gateway-fallback"
              checked={fallbackEnabled}
              onCheckedChange={setFallbackEnabled}
              disabled={isPending}
            />
          </div>
        </div>

        {!stripeEnabled && !payuEnabled && (
          <p className="text-xs font-medium text-destructive">
            Warning: Both payment gateways are disabled. Customers will not be
            able to initialize online payments.
          </p>
        )}

        <div className="flex justify-end">
          <Button type="submit" size="sm" disabled={!dirty || isPending}>
            {isPending ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="mr-1.5 h-3.5 w-3.5" />
            )}
            Save gateways
          </Button>
        </div>
      </form>
    </Can>
  );
}

export function PaymentGatewaysSection() {
  const { data, isLoading, isError } = usePaymentGatewaySettings();

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading payment gateway settings...
      </div>
    );
  }

  if (isError || !data) {
    return (
      <p className="text-xs text-destructive">
        Could not load payment gateway settings.
      </p>
    );
  }

  const formKey = `${data.stripeEnabled}-${data.payuEnabled}-${data.fallbackEnabled}-${data.stripeConfigured}-${data.payuConfigured}`;
  return <PaymentGatewaysForm key={formKey} initial={data} />;
}
