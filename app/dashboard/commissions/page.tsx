"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useCarriers } from "@/hooks/carriers/use-carriers";
import {
  useCarrierCommissionSettings,
  useCommissionPreview,
  useGlobalCommissionSettings,
  useUpdateCarrierCommissionSettings,
  useUpdateGlobalCommissionSettings,
} from "@/hooks/settings/use-settings";
import { useDebounce } from "@/hooks/use-debounce";
import type { Carrier } from "@/types/carriers";
import type { CommissionMode, CommissionPreviewInput } from "@/types/settings";
import { formatCurrency } from "@/utils/format-currency";
import { Can } from "@/components/auth/can";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertTriangle,
  Calculator,
  Check,
  Globe,
  Loader2,
  Pencil,
  Percent,
  Truck,
} from "lucide-react";

const MODES: { value: CommissionMode; label: string; description: string }[] = [
  {
    value: "TARGET_UPLIFT",
    label: "Target uplift",
    description:
      "The customer pays the carrier price plus the target %, and that already includes VAT. At 30%: carrier 100 → customer pays 130 (our fee 5.69 + VAT 24.31).",
  },
  {
    value: "FIXED_MARKUP",
    label: "Fixed markup",
    description:
      "Each carrier adds its own % or fixed amount per route type (set on the carrier), then VAT goes on top. At 20%: carrier 100 → 120 + VAT 27.60 = 147.60.",
  },
  {
    value: "NONE",
    label: "No commission",
    description:
      "We add nothing; the customer pays the carrier price plus VAT. Carrier 100 → 100 + VAT 23 = 123.",
  },
];

const modeLabel = (mode: CommissionMode | null | undefined) =>
  MODES.find((m) => m.value === mode)?.label ?? "Fixed markup";

/** "30" -> 30; anything that is not a number from 0 to 500 -> null. */
function parsePercent(raw: string): number | null {
  if (raw.trim() === "") return null;
  const value = Number(raw.replace(",", "."));
  return Number.isFinite(value) && value >= 0 && value <= 500 ? value : null;
}

function ModeSelect({
  id,
  value,
  onChange,
  inheritLabel,
}: {
  id: string;
  value: CommissionMode | "INHERIT";
  onChange: (value: CommissionMode | "INHERIT") => void;
  /** Adds an "Inherit" option showing what it resolves to. */
  inheritLabel?: string;
}) {
  return (
    <Select
      value={value}
      onValueChange={(v) => onChange(v as CommissionMode | "INHERIT")}
    >
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {inheritLabel && (
          <SelectItem value="INHERIT" description="Follow the global setting">
            {inheritLabel}
          </SelectItem>
        )}
        {MODES.map((m) => (
          <SelectItem key={m.value} value={m.value} description={m.description}>
            {m.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

// ─── Global ──────────────────────────────────────────────────────────────────

function GlobalCard() {
  const { data, isLoading } = useGlobalCommissionSettings();
  const supported = data?.mode !== undefined;
  const saved = {
    mode: data?.mode ?? ("FIXED_MARKUP" as CommissionMode),
    target: data?.targetUpliftPercent ?? 30,
    threshold: data?.minThresholdEnabled ?? true,
    maxCap: data?.maxCapEnabled ?? true,
  };

  return (
    <Card className="flex-[3] min-w-[320px]">
      <CardHeader>
        <CardTitle>
          <Globe className="size-4 text-primary" />
          Global commission
        </CardTitle>
        <CardAction>
          <Badge variant="success">Applies without an override</Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <Loader2 className="size-5 animate-spin text-primary" />
        ) : !supported ? (
          <p className="text-sm text-muted-foreground">
            The server does not know commission modes yet. Deploy mls-server
            with PR #24, then reload.
          </p>
        ) : (
          // Keyed on the saved values: a save or refetch restarts the form.
          <GlobalForm key={JSON.stringify(saved)} saved={saved} />
        )}
      </CardContent>
    </Card>
  );
}

function GlobalForm({
  saved,
}: {
  saved: { mode: CommissionMode; target: number; threshold: boolean; maxCap: boolean };
}) {
  const { mutate: save, isPending } = useUpdateGlobalCommissionSettings();
  const [mode, setMode] = useState<CommissionMode>(saved.mode);
  const [target, setTarget] = useState(String(saved.target));
  const [threshold, setThreshold] = useState(saved.threshold);
  const [maxCap, setMaxCap] = useState(saved.maxCap);

  const targetValue = parsePercent(target);
  const dirty =
    mode !== saved.mode ||
    targetValue !== saved.target ||
    threshold !== saved.threshold ||
    maxCap !== saved.maxCap;

  const activeModeMeta = MODES.find((m) => m.value === mode);

  return (
    <div className="space-y-4">
      <Tabs
        value={mode}
        onValueChange={(v) => setMode(v as CommissionMode)}
      >
        <TabsList>
          {MODES.map((m) => (
            <TabsTrigger key={m.value} value={m.value}>
              {m.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <p className="text-sm text-admin-strong">
        {activeModeMeta?.description}
      </p>

      {mode === "TARGET_UPLIFT" && (
        <div className="max-w-sm space-y-1.5">
          <Label
            htmlFor="global-target"
            className="text-[13px] font-semibold text-admin-strong"
          >
            Target uplift (%)
          </Label>
          <Input
            id="global-target"
            inputMode="decimal"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            aria-invalid={targetValue === null}
          />
          <p className="text-xs text-muted-foreground">
            Total the customer pays over the carrier price, VAT included. 30
            means carrier 100.00 becomes 130.00.
          </p>
        </div>
      )}

      {mode !== "NONE" && (
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-4 rounded-xl border border-border bg-background p-3.5">
            <div className="space-y-0.5">
              <Label
                htmlFor="global-threshold"
                className="font-semibold text-admin-ink"
              >
                Minimum commission safety net
              </Label>
              <p className="text-xs text-muted-foreground">
                Below the price threshold we add a flat amount instead (e.g.
                carrier 30 → 30 + 25 = 55). Amounts are edited in{" "}
                <Link
                  href="/dashboard/settings"
                  className="font-semibold text-primary hover:underline"
                >
                  Settings
                </Link>{" "}
                or per carrier.
              </p>
            </div>
            <Switch
              id="global-threshold"
              checked={threshold}
              onCheckedChange={setThreshold}
            />
          </div>

          <div className="flex items-start justify-between gap-4 rounded-xl border border-border bg-background p-3.5">
            <div className="space-y-0.5">
              <Label
                htmlFor="global-max-cap"
                className="font-semibold text-admin-ink"
              >
                Maximum commission cap
              </Label>
              <p className="text-xs text-muted-foreground">
                Caps commission on large shipments at the configured PLN/EUR
                ceiling (empty field = no cap). Edit caps in{" "}
                <Link
                  href="/dashboard/settings"
                  className="font-semibold text-primary hover:underline"
                >
                  Settings
                </Link>{" "}
                or per carrier.
              </p>
            </div>
            <Switch
              id="global-max-cap"
              checked={maxCap}
              onCheckedChange={setMaxCap}
            />
          </div>
        </div>
      )}

      <div className="flex justify-end pt-1">
        <Can do="staff:write" fallback="disable">
          <Button
            disabled={
              !dirty ||
              isPending ||
              (mode === "TARGET_UPLIFT" && targetValue === null)
            }
            onClick={() =>
              save({
                mode,
                ...(targetValue !== null
                  ? { targetUpliftPercent: targetValue }
                  : {}),
                minThresholdEnabled: threshold,
                maxCapEnabled: maxCap,
              })
            }
          >
            {isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Check className="size-4" />
            )}
            Save global commission
          </Button>
        </Can>
      </div>
    </div>
  );
}

// ─── Per-carrier overrides ───────────────────────────────────────────────────

function CarrierOverrideRow({
  carrier,
  globalMode,
  globalTarget,
}: {
  carrier: Carrier;
  globalMode: CommissionMode;
  globalTarget: number;
}) {
  const { data, isLoading } = useCarrierCommissionSettings(carrier.id);
  const nameCell = (
    <TableCell className="font-semibold text-admin-ink">
      <div className="flex items-center gap-2">
        <span>{carrier.name}</span>
        {!carrier.isActive && <Badge variant="neutral">Inactive</Badge>}
      </div>
    </TableCell>
  );

  if (isLoading || !data) {
    return (
      <TableRow>
        {nameCell}
        <TableCell colSpan={3}>
          {isLoading ? (
            <Loader2 className="size-4 animate-spin text-muted-foreground" />
          ) : (
            <span className="text-sm text-muted-foreground">
              Could not load
            </span>
          )}
        </TableCell>
      </TableRow>
    );
  }

  const savedMode = data.commissionMode ?? "INHERIT";
  const savedTarget = data.targetUpliftPercent ?? null;
  return (
    <OverrideControls
      key={`${savedMode}:${savedTarget}`}
      carrier={carrier}
      nameCell={nameCell}
      savedMode={savedMode}
      savedTarget={savedTarget}
      globalMode={globalMode}
      globalTarget={globalTarget}
    />
  );
}

function OverrideControls({
  carrier,
  nameCell,
  savedMode,
  savedTarget,
  globalMode,
  globalTarget,
}: {
  carrier: Carrier;
  nameCell: React.ReactNode;
  savedMode: CommissionMode | "INHERIT";
  savedTarget: number | null;
  globalMode: CommissionMode;
  globalTarget: number;
}) {
  const { mutate: save, isPending } = useUpdateCarrierCommissionSettings();
  const [mode, setMode] = useState<CommissionMode | "INHERIT">(savedMode);
  const [target, setTarget] = useState(
    savedTarget == null ? "" : String(savedTarget),
  );

  const targetValue = parsePercent(target);
  const targetInvalid = target.trim() !== "" && targetValue === null;
  const effectiveMode = mode === "INHERIT" ? globalMode : mode;
  const dirty = mode !== savedMode || targetValue !== savedTarget;

  return (
    <TableRow>
      {nameCell}
      <TableCell className="min-w-52">
        <ModeSelect
          id={`mode-${carrier.id}`}
          value={mode}
          onChange={setMode}
          inheritLabel={`Global (${modeLabel(globalMode)})`}
        />
      </TableCell>
      <TableCell className="w-40">
        {effectiveMode === "TARGET_UPLIFT" ? (
          <Input
            aria-label={`${carrier.name} target uplift percent`}
            inputMode="decimal"
            placeholder={`${globalTarget} (global)`}
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            aria-invalid={targetInvalid}
          />
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        )}
      </TableCell>
      <TableCell className="text-right">
        <Can do="staff:write" fallback="disable">
          <Button
            size="sm"
            variant="outline"
            disabled={!dirty || isPending || targetInvalid}
            onClick={() =>
              save({
                carrierId: carrier.id,
                payload: {
                  commissionMode: mode === "INHERIT" ? null : mode,
                  targetUpliftPercent: targetValue,
                },
              })
            }
          >
            {isPending ? <Loader2 className="size-3.5 animate-spin" /> : "Save"}
          </Button>
        </Can>
      </TableCell>
    </TableRow>
  );
}

function OverridesCard() {
  const { data: carriers, isLoading } = useCarriers();
  const { data: global } = useGlobalCommissionSettings();
  const globalMode = global?.mode ?? "FIXED_MARKUP";
  const globalTarget = global?.targetUpliftPercent ?? 30;

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <CardTitle>
          <Truck className="size-4 text-primary" />
          Carrier overrides
        </CardTitle>
        <CardDescription>
          Leave on Global to inherit, or override a carrier&apos;s mode or
          target uplift.
        </CardDescription>
        <CardAction>
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/carriers">
              <Pencil className="size-3.5" />
              Edit on carrier
            </Link>
          </Button>
        </CardAction>
      </CardHeader>
      {isLoading ? (
        <CardContent>
          <Loader2 className="size-5 animate-spin text-primary" />
        </CardContent>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Carrier</TableHead>
              <TableHead>Mode</TableHead>
              <TableHead>Target %</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">Save</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(carriers ?? []).map((carrier) => (
              <CarrierOverrideRow
                key={carrier.id}
                carrier={carrier}
                globalMode={globalMode}
                globalTarget={globalTarget}
              />
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}

// ─── Calculator ──────────────────────────────────────────────────────────────

function CalculatorCard() {
  const { data: carriers } = useCarriers();
  const [chosenSlug, setCarrierSlug] = useState("");
  const [price, setPrice] = useState("100");
  const [currency, setCurrency] = useState<"PLN" | "EUR">("PLN");
  const [origin, setOrigin] = useState("PL");
  const [dest, setDest] = useState("PL");
  const [business, setBusiness] = useState(false);

  const carrierSlug = chosenSlug || carriers?.[0]?.slug || "";

  const input = useMemo<CommissionPreviewInput | null>(() => {
    const carrierPrice = Number(price.replace(",", "."));
    const country = /^[A-Z]{2}$/;
    if (!carrierSlug || !(carrierPrice > 0)) return null;
    if (!country.test(origin) || !country.test(dest)) return null;
    return {
      carrierPrice,
      carrierSlug,
      originCountry: origin,
      destCountry: dest,
      currency,
      ...(business ? { customsType: "S" } : {}),
    };
  }, [carrierSlug, price, currency, origin, dest, business]);

  const debounced = useDebounce(input, 400);
  const { data, isFetching, isError } = useCommissionPreview(debounced);
  const b = data?.breakdown;
  const money = (n: number) => formatCurrency(b?.currency ?? currency, n);

  return (
    <Card className="flex-[2] min-w-[320px]">
      <CardHeader>
        <CardTitle>
          <Calculator className="size-4 text-primary" />
          Calculator
        </CardTitle>
        <CardAction>
          <span className="text-xs text-muted-foreground">Asks the server</span>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label
              htmlFor="calc-carrier"
              className="text-[13px] font-semibold text-admin-strong"
            >
              Carrier
            </Label>
            <Select value={carrierSlug} onValueChange={setCarrierSlug}>
              <SelectTrigger id="calc-carrier" className="w-full">
                <SelectValue placeholder="Choose a carrier" />
              </SelectTrigger>
              <SelectContent>
                {(carriers ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.slug}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label
              htmlFor="calc-price"
              className="text-[13px] font-semibold text-admin-strong"
            >
              Carrier price (net)
            </Label>
            <Input
              id="calc-price"
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label
              htmlFor="calc-currency"
              className="text-[13px] font-semibold text-admin-strong"
            >
              Currency
            </Label>
            <Select
              value={currency}
              onValueChange={(v) => setCurrency(v as "PLN" | "EUR")}
            >
              <SelectTrigger id="calc-currency" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PLN">PLN</SelectItem>
                <SelectItem value="EUR">EUR</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label
              htmlFor="calc-origin"
              className="text-[13px] font-semibold text-admin-strong"
            >
              From (ISO2)
            </Label>
            <Input
              id="calc-origin"
              className="font-mono uppercase"
              maxLength={2}
              value={origin}
              onChange={(e) => setOrigin(e.target.value.toUpperCase())}
            />
          </div>
          <div className="space-y-1.5">
            <Label
              htmlFor="calc-dest"
              className="text-[13px] font-semibold text-admin-strong"
            >
              To (ISO2)
            </Label>
            <Input
              id="calc-dest"
              className="font-mono uppercase"
              maxLength={2}
              value={dest}
              onChange={(e) => setDest(e.target.value.toUpperCase())}
            />
          </div>
          <div className="flex items-center gap-2 sm:col-span-2">
            <Switch
              id="calc-business"
              checked={business}
              onCheckedChange={setBusiness}
            />
            <Label
              htmlFor="calc-business"
              className="text-[13px] font-semibold text-admin-strong"
            >
              Business customer
            </Label>
          </div>
        </div>

        <div
          className="rounded-[14px] border-2 border-primary bg-admin-tint p-3.5"
          aria-live="polite"
        >
          {!input ? (
            <p className="text-sm text-muted-foreground">
              Enter a carrier price and two-letter country codes.
            </p>
          ) : isError ? (
            <p className="text-sm font-medium text-danger-fg">
              The server could not price this. Check it runs mls-server PR #24.
            </p>
          ) : !b ? (
            <Loader2 className="size-5 animate-spin text-primary" />
          ) : (
            <dl
              className={`grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm ${isFetching ? "opacity-60" : ""}`}
            >
              <dt className="text-muted-foreground">Carrier</dt>
              <dd className="text-right font-semibold tabular-nums text-admin-ink">
                {money(b.carrier)}
              </dd>
              <dt className="text-muted-foreground">Commission</dt>
              <dd className="flex items-center justify-end gap-2 font-semibold tabular-nums text-admin-ink">
                {data.capApplied && (
                  <Badge variant="warning">Capped</Badge>
                )}
                {data.floorApplied && (
                  <Badge variant="neutral">Min floor</Badge>
                )}
                <span>{money(b.handlingFee)}</span>
              </dd>
              {data.appliedCap != null && (
                <>
                  <dt className="text-xs text-muted-foreground">Active cap</dt>
                  <dd className="text-right text-xs font-medium tabular-nums text-muted-foreground">
                    {money(data.appliedCap)}
                  </dd>
                </>
              )}
              {b.pickupFee > 0 && (
                <>
                  <dt className="text-muted-foreground">Pickup fee</dt>
                  <dd className="text-right font-semibold tabular-nums text-admin-ink">
                    {money(b.pickupFee)}
                  </dd>
                </>
              )}
              <dt className="text-muted-foreground">VAT ({b.vatRate}%)</dt>
              <dd className="text-right font-semibold tabular-nums text-admin-ink">
                {money(b.vat)}
              </dd>
              <dt className="border-t border-admin-line pt-1.5 font-semibold text-admin-ink">
                Checkout charges
              </dt>
              <dd className="border-t border-admin-line pt-1.5 text-right text-lg font-bold tabular-nums text-admin-ink">
                {money(b.total)}
              </dd>
              <dt className="text-xs text-muted-foreground">Mode</dt>
              <dd className="text-right text-xs text-muted-foreground">
                {modeLabel(data.settings.mode)}
                {data.settings.mode === "TARGET_UPLIFT" &&
                  ` ${data.settings.targetUpliftPercent}%`}
                {" · "}
                {data.upliftPercent}% over carrier
              </dd>
            </dl>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Commissions (W4): how the customer price is built from the carrier price,
 * globally and per carrier, with a calculator that asks the server.
 */
export default function CommissionsPage() {
  return (
    <div className="space-y-5">
      <div>
        <span className="text-[13px] font-medium text-muted-foreground">
          Finance
        </span>
        <h1 className="mt-0.5 flex items-center gap-2.5 text-[26px] leading-8 font-bold tracking-tight text-admin-ink">
          <Percent className="size-6 text-primary" />
          Commissions
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          What Momentum adds on top of the carrier&apos;s price. Checkout uses
          these numbers; the calculator asks the server what a customer would
          pay.
        </p>
      </div>

      <div role="note" className="mls-note mls-note-warn">
        <AlertTriangle aria-hidden="true" />
        <span>
          Target uplift charges VAT on the handling fee as well (carrier 100 +
          fee 5.69 + VAT 24.31 = 130.00 at 23%). Confirm this VAT base with the
          accountant before switching it on for live customers.
        </span>
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <GlobalCard />
        <CalculatorCard />
      </div>

      <OverridesCard />
    </div>
  );
}
