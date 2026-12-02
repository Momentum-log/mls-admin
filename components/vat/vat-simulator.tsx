"use client";

import { useState } from "react";
import { useSimulateVat } from "@/hooks/admin/use-vat";
import {
  CLIENT_TYPES,
  CLIENT_TYPE_LABEL,
  ROUTE_LABEL,
  type ClientType,
} from "@/types/vat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Play } from "lucide-react";

/**
 * "Why did this get 0%?" in ten seconds: pick a journey and a client type and
 * see the VAT the live matrix gives, next to the built-in defaults.
 */
export function VatSimulator() {
  const [pickup, setPickup] = useState("PL");
  const [delivery, setDelivery] = useState("DE");
  const [clientType, setClientType] = useState<ClientType>("PL_B2B");
  const { mutate, data, isPending } = useSimulateVat();

  const valid = pickup.trim().length === 2 && delivery.trim().length === 2;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <Play className="size-4 text-primary" />
          Simulator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Check what VAT a journey gets under the live matrix. Nothing is saved.
        </p>

        <form
          className="grid gap-4 sm:grid-cols-4 sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            mutate({
              pickupCountry: pickup.trim().toUpperCase(),
              deliveryCountry: delivery.trim().toUpperCase(),
              clientType,
            });
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="sim-from" className="text-[13px] font-semibold text-admin-strong">
              From country (ISO2)
            </Label>
            <Input
              id="sim-from"
              className="font-mono uppercase"
              maxLength={2}
              value={pickup}
              onChange={(e) => setPickup(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sim-to" className="text-[13px] font-semibold text-admin-strong">
              To country (ISO2)
            </Label>
            <Input
              id="sim-to"
              className="font-mono uppercase"
              maxLength={2}
              value={delivery}
              onChange={(e) => setDelivery(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[13px] font-semibold text-admin-strong">
              Client type
            </Label>
            <Select
              value={clientType}
              onValueChange={(v) => setClientType(v as ClientType)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CLIENT_TYPES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {CLIENT_TYPE_LABEL[c]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" disabled={!valid || isPending}>
            {isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Play className="size-4" />
            )}
            Check
          </Button>
        </form>

        {data && (
          <div className="flex flex-wrap items-center gap-4 rounded-[14px] border-2 border-primary bg-admin-tint p-4">
            <Badge
              variant={
                data.decision.vatCode === "23"
                  ? "info"
                  : data.decision.vatCode === "0"
                    ? "success"
                    : data.decision.vatCode === "RC"
                      ? "violet"
                      : data.decision.vatCode === "NP_REVIEW"
                        ? "warning"
                        : "neutral"
              }
              className="h-8 px-3 text-base"
            >
              {data.decision.vatCode}
            </Badge>
            <div className="space-y-0.5 text-sm">
              <div className="flex flex-wrap items-center gap-2 font-semibold text-admin-ink">
                <span>
                  {data.decision.vatRatePercent}% · Route {data.decision.routeType} (
                  {ROUTE_LABEL[data.decision.routeType]}) · matrix v{data.matrixVersion}
                </span>
                {data.decision.needsReview && (
                  <Badge variant="warning">Needs review</Badge>
                )}
              </div>
              <p
                className={
                  data.differsFromSeed
                    ? "text-xs font-semibold text-danger-fg"
                    : "text-xs text-muted-foreground"
                }
              >
                {data.differsFromSeed
                  ? `Built-in defaults would give ${data.seed.vatCode} (${data.seed.vatRatePercent}%). A cell was edited.`
                  : "Same as built-in defaults."}
              </p>
              {data.decision.noteEn && (
                <p className="text-xs text-admin-strong">{data.decision.noteEn}</p>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
