"use client";

import { useState } from "react";
import Link from "next/link";
import { useCarriers } from "@/hooks/carriers/use-carriers";
import {
  useMomentumSettings,
  useUpdateMomentumSettings,
} from "@/hooks/settings/use-settings";
import type {
  MomentumChargeCurrency,
  MomentumLane,
  MomentumSettings,
} from "@/types/settings";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertTriangle,
  ArrowLeftRight,
  Banknote,
  Check,
  Eye,
  Loader2,
  Plane,
} from "lucide-react";

type LaneKey = "ngToEu" | "euToNg";
type LaneForm = Record<keyof MomentumLane, string>;
type PriceField = "ratePerKg" | "belowMinimumFlatFee" | "expressRatePerKg";

interface FormState {
  ngToEu: LaneForm;
  euToNg: LaneForm;
  ngnPerEur: string;
  plnPerEur: string;
  weightStepKg: string;
  maxQuotableKg: string;
  whatsappNumber: string;
  dimensionalEnabled: boolean;
  dimensionalDivisor: string;
}

const LANES: { key: LaneKey; title: string }[] = [
  { key: "ngToEu", title: "Nigeria → EU" },
  { key: "euToNg", title: "EU → Nigeria" },
];

/** Currencies a lane can be priced in. */
const CURRENCIES: {
  code: MomentumChargeCurrency;
  label: string;
  symbol: string;
  chargeable: boolean;
}[] = [
  { code: "EUR", label: "Euro", symbol: "€", chargeable: true },
  { code: "PLN", label: "Polish złoty", symbol: "zł", chargeable: true },
  { code: "NGN", label: "Nigerian naira", symbol: "₦", chargeable: true },
];
const symbolOf = (code: string) =>
  CURRENCIES.find((c) => c.code === code)?.symbol ?? code;

const PRICE_FIELDS: PriceField[] = [
  "ratePerKg",
  "belowMinimumFlatFee",
  "expressRatePerKg",
];

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Units of `currency` per €1 from the reference rates, or null if unknown. */
function perEur(
  currency: string,
  form: Pick<FormState, "ngnPerEur" | "plnPerEur">,
): number | null {
  if (currency === "EUR") return 1;
  const raw =
    currency === "PLN"
      ? form.plnPerEur
      : currency === "NGN"
        ? form.ngnPerEur
        : "";
  const n = Number(raw);
  return raw.trim() !== "" && Number.isFinite(n) && n > 0 ? n : null;
}

/** `amount` in `from` expressed in `to` with the reference rates, or null. */
function convert(
  amount: number,
  from: string,
  to: string,
  form: Pick<FormState, "ngnPerEur" | "plnPerEur">,
) {
  const a = perEur(from, form);
  const b = perEur(to, form);
  return a && b ? (amount / a) * b : null;
}

const str = (value: number | null) => (value === null ? "" : String(value));

const laneToForm = (lane: MomentumLane): LaneForm => ({
  chargeCurrency: lane.chargeCurrency ?? "EUR",
  ratePerKg: str(lane.ratePerKg),
  minChargeableKg: str(lane.minChargeableKg),
  belowMinimumFlatFee: str(lane.belowMinimumFlatFee),
  transitDaysMin: str(lane.transitDaysMin),
  transitDaysMax: str(lane.transitDaysMax),
  expressRatePerKg: str(lane.expressRatePerKg),
  expressTransitDaysMin: str(lane.expressTransitDaysMin),
  expressTransitDaysMax: str(lane.expressTransitDaysMax),
});

const toForm = (s: MomentumSettings): FormState => ({
  ngToEu: laneToForm(s.ngToEu),
  euToNg: laneToForm(s.euToNg),
  ngnPerEur: str(s.ngnPerEur),
  plnPerEur: str(s.plnPerEur ?? null),
  weightStepKg: str(s.weightStepKg),
  maxQuotableKg: str(s.maxQuotableKg),
  whatsappNumber: s.whatsappNumber ?? "",
  dimensionalEnabled: s.dimensionalWeight.enabled,
  dimensionalDivisor: str(s.dimensionalWeight.divisor),
});

/** A number, null for an empty optional field, or undefined when invalid. */
const parse = (
  value: string,
  optional: boolean,
  integer = false,
): number | null | undefined => {
  if (value.trim() === "") return optional ? null : undefined;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return undefined;
  if (integer && !Number.isInteger(n)) return undefined;
  return n;
};

/** The settings to send, or a message saying what is wrong. */
function toSettings(form: FormState): MomentumSettings | string {
  const lanes = {} as Record<LaneKey, MomentumLane>;
  for (const { key, title } of LANES) {
    const f = form[key];
    const lane = {
      chargeCurrency: f.chargeCurrency as MomentumChargeCurrency,
      ratePerKg: parse(f.ratePerKg, true),
      minChargeableKg: parse(f.minChargeableKg, false),
      belowMinimumFlatFee: parse(f.belowMinimumFlatFee, true),
      transitDaysMin: parse(f.transitDaysMin, false, true),
      transitDaysMax: parse(f.transitDaysMax, false, true),
      expressRatePerKg: parse(f.expressRatePerKg, true),
      expressTransitDaysMin: parse(f.expressTransitDaysMin, false, true),
      expressTransitDaysMax: parse(f.expressTransitDaysMax, false, true),
    };
    if (Object.values(lane).some((v) => v === undefined)) {
      return `${title}: every price and day field needs a valid number (leave flat fee or express empty to switch them off).`;
    }
    if (lane.ratePerKg === 0)
      return `${title}: the price per kg must be above 0, or empty.`;
    if (lane.transitDaysMin! > lane.transitDaysMax!) {
      return `${title}: standard days "from" is after "to".`;
    }
    if (lane.expressTransitDaysMin! > lane.expressTransitDaysMax!) {
      return `${title}: express days "from" is after "to".`;
    }
    lanes[key] = lane as MomentumLane;
  }

  const ngnPerEur = parse(form.ngnPerEur, true);
  const weightStepKg = parse(form.weightStepKg, false);
  const divisor = parse(form.dimensionalDivisor, false, true);
  const maxQuotableKg = parse(form.maxQuotableKg, true);
  const whatsappDigits = form.whatsappNumber.replace(/[\s()+-]/g, "");
  if (maxQuotableKg === undefined || maxQuotableKg === 0) {
    return "The quote limit must be a weight above 0, or empty for no limit.";
  }
  if (whatsappDigits && !/^\d{8,15}$/.test(whatsappDigits)) {
    return "WhatsApp number: use the international number, digits only, e.g. 2348012345678.";
  }
  const plnPerEur = parse(form.plnPerEur, true);
  if (ngnPerEur === undefined || ngnPerEur === 0)
    return "Naira per €1 must be a number above 0, or empty.";
  if (plnPerEur === undefined || plnPerEur === 0 || (plnPerEur ?? 0) > 100) {
    return "Złoty per €1 must be a number above 0 (and under 100), or empty.";
  }
  if (!weightStepKg || weightStepKg > 10)
    return "The weight step must be between 0 and 10 kg.";
  if (!divisor || divisor < 1000 || divisor > 10000)
    return "The volumetric divisor must be 1000 to 10000.";

  return {
    ...lanes,
    ngnPerEur,
    plnPerEur,
    weightStepKg,
    maxQuotableKg,
    whatsappNumber: whatsappDigits || null,
    dimensionalWeight: { enabled: form.dimensionalEnabled, divisor },
  };
}

/** Same rules as the server's quoteMomentum, for the preview only. */
function previewPrice(
  lane: MomentumLane,
  weight: number,
  step: number,
  express: boolean,
) {
  const rate = express ? lane.expressRatePerKg : lane.ratePerKg;
  if (rate === null || lane.ratePerKg === null || weight <= 0) return null;
  const kg = Math.ceil(weight / step - 1e-9) * step;
  if (kg < lane.minChargeableKg) {
    if (!express && lane.belowMinimumFlatFee !== null)
      return lane.belowMinimumFlatFee;
    return rate * lane.minChargeableKg;
  }
  return rate * kg;
}

function money(amount: number, currency: string) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(
    amount,
  );
}

function Field({
  id,
  label,
  hint,
  value,
  onChange,
  step = "any",
  placeholder,
}: {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  step?: string;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-[13px] font-semibold text-admin-strong">
        {label}
      </Label>
      <Input
        id={id}
        type="number"
        min={0}
        step={step}
        inputMode="decimal"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function MomentumForm({ initial }: { initial: MomentumSettings }) {
  const { mutate: save, isPending } = useUpdateMomentumSettings();
  const [form, setForm] = useState<FormState>(() => toForm(initial));
  const [activeLane, setActiveLane] = useState<LaneKey>("ngToEu");
  const [previewKg, setPreviewKg] = useState("10");

  const result = toSettings(form);
  const error = typeof result === "string" ? result : null;
  const settings = typeof result === "string" ? null : result;

  const [notes, setNotes] = useState<Partial<Record<LaneKey, string>>>({});

  const setLane = (key: LaneKey, field: keyof MomentumLane, value: string) =>
    setForm((f) => ({ ...f, [key]: { ...f[key], [field]: value } }));

  /**
   * A new currency means new prices. With a reference rate the current ones
   * are converted as a starting point; without one they are cleared. Either
   * way staff type or check the amounts: nothing is reinterpreted silently.
   */
  const changeCurrency = (key: LaneKey, next: string) => {
    const lane = form[key];
    const from = lane.chargeCurrency;
    if (next === from) return;
    let converted = true;
    const prices = Object.fromEntries(
      PRICE_FIELDS.map((field) => {
        const raw = lane[field];
        if (raw.trim() === "") return [field, ""];
        const value = convert(Number(raw), from, next, form);
        if (value === null) {
          converted = false;
          return [field, ""];
        }
        return [field, String(round2(value))];
      }),
    );
    setForm((f) => ({
      ...f,
      [key]: { ...f[key], ...prices, chargeCurrency: next },
    }));
    const hadPrices = PRICE_FIELDS.some((field) => lane[field].trim() !== "");
    setNotes((n) => ({
      ...n,
      [key]: !hadPrices
        ? `Type the prices in ${symbolOf(next)}.`
        : converted
          ? `Prices converted from ${symbolOf(from)} with your reference rates. Check each one and type the exact ${symbolOf(next)} amounts you want before saving.`
          : `Prices cleared: there is no reference rate between ${symbolOf(from)} and ${symbolOf(next)}. Type the ${symbolOf(next)} prices.`,
    }));
  };

  /** "≈ ₦23,000" next to a price, from the reference rates. */
  const equivalent = (raw: string, currency: string) => {
    if (raw.trim() === "" || !Number.isFinite(Number(raw))) return null;
    const others = ["NGN", "EUR", "PLN"].filter((c) => c !== currency);
    const parts = others
      .map((c) => {
        const v = convert(Number(raw), currency, c, form);
        return v === null ? null : money(round2(v), c);
      })
      .filter(Boolean);
    return parts.length
      ? `≈ ${parts.join(" · ")} at your reference rates.`
      : null;
  };

  const laneMeta = LANES.find((l) => l.key === activeLane)!;
  const f = form[activeLane];
  const currency = f.chargeCurrency;
  const symbol = symbolOf(currency);
  const id = (field: string) => `${activeLane}-${field}`;

  const weightNum = Number(previewKg) || 0;
  const activeLaneSettings = settings ? settings[activeLane] : null;
  const roundedKg =
    settings && weightNum > 0
      ? Math.ceil(weightNum / settings.weightStepKg - 1e-9) *
        settings.weightStepKg
      : 0;
  const overLimit =
    settings !== null &&
    settings.maxQuotableKg !== null &&
    roundedKg > settings.maxQuotableKg;

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (settings) save(settings);
      }}
    >
      <Tabs
        value={activeLane}
        onValueChange={(v) => setActiveLane(v as LaneKey)}
      >
        <TabsList>
          {LANES.map((lane) => (
            <TabsTrigger key={lane.key} value={lane.key}>
              <Plane className="size-3.5" />
              {lane.title}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="flex flex-wrap items-start gap-5">
        <Card className="flex-[3] min-w-[340px]">
          <CardHeader>
            <CardTitle>
              <Banknote className="size-4 text-primary" />
              Prices · {laneMeta.title}
            </CardTitle>
            <CardAction>
              <Badge variant="neutral">Charged in {currency}</Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label
                htmlFor={id("currency")}
                className="text-[13px] font-semibold text-admin-strong"
              >
                Prices typed in
              </Label>
              <Select
                value={currency}
                onValueChange={(v) => changeCurrency(activeLane, v)}
              >
                <SelectTrigger id={id("currency")} className="w-full sm:w-72">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((c) => (
                    <SelectItem
                      key={c.code}
                      value={c.code}
                      disabled={!c.chargeable}
                      description={
                        c.chargeable
                          ? undefined
                          : "Needs a naira payment gateway (Paystack). Coming later."
                      }
                    >
                      {c.label} ({c.symbol})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                The prices below are typed in this currency, and it is the
                route&apos;s default. Customers can still pay in PLN, EUR or
                NGN: the server converts at the NBP rate (NGN only while
                Paystack is on).
              </p>
              {notes[activeLane] && (
                <div className="mls-note mls-note-warn" role="status">
                  <span>{notes[activeLane]}</span>
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field
                id={id("rate")}
                label={`Price per kg (${symbol})`}
                placeholder={`e.g. ${currency === "PLN" ? "60" : "14"}`}
                hint={
                  equivalent(f.ratePerKg, currency) ??
                  (f.ratePerKg.trim() === ""
                    ? "Empty: route not priced online."
                    : undefined)
                }
                value={f.ratePerKg}
                onChange={(v) => setLane(activeLane, "ratePerKg", v)}
              />
              <Field
                id={id("min")}
                label="Minimum weight (kg)"
                value={f.minChargeableKg}
                onChange={(v) => setLane(activeLane, "minChargeableKg", v)}
              />
              <Field
                id={id("flat")}
                label={`Flat fee under min (${symbol})`}
                hint={
                  equivalent(f.belowMinimumFlatFee, currency) ??
                  "Empty: charged at minimum weight."
                }
                placeholder="Not set"
                value={f.belowMinimumFlatFee}
                onChange={(v) => setLane(activeLane, "belowMinimumFlatFee", v)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id={id("days-min")}
                label="Standard days, from"
                step="1"
                value={f.transitDaysMin}
                onChange={(v) => setLane(activeLane, "transitDaysMin", v)}
              />
              <Field
                id={id("days-max")}
                label="Standard days, to"
                step="1"
                value={f.transitDaysMax}
                onChange={(v) => setLane(activeLane, "transitDaysMax", v)}
              />
            </div>

            <div className="space-y-4 rounded-xl border border-border bg-background p-4">
              <Field
                id={id("express")}
                label={`Express price per kg (${symbol}, optional)`}
                hint={
                  equivalent(f.expressRatePerKg, currency) ??
                  "Empty: express is not sold online. Customers see a contact link instead."
                }
                placeholder="Not set"
                value={f.expressRatePerKg}
                onChange={(v) => setLane(activeLane, "expressRatePerKg", v)}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  id={id("x-days-min")}
                  label="Express days, from"
                  step="1"
                  value={f.expressTransitDaysMin}
                  onChange={(v) =>
                    setLane(activeLane, "expressTransitDaysMin", v)
                  }
                />
                <Field
                  id={id("x-days-max")}
                  label="Express days, to"
                  step="1"
                  value={f.expressTransitDaysMax}
                  onChange={(v) =>
                    setLane(activeLane, "expressTransitDaysMax", v)
                  }
                />
              </div>
            </div>

            <div className="grid gap-4 border-t border-admin-line-soft pt-4 sm:grid-cols-2">
              <Field
                id="weight-step"
                label="Weight rounding step (kg)"
                value={form.weightStepKg}
                onChange={(v) => setForm({ ...form, weightStepKg: v })}
              />
              <Field
                id="dim-divisor"
                label="Dimensional weight divisor (cm³/kg)"
                step="1"
                value={form.dimensionalDivisor}
                onChange={(v) => setForm({ ...form, dimensionalDivisor: v })}
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-background p-3.5">
              <div>
                <Label htmlFor="dim-on" className="font-semibold text-admin-ink">
                  Dimensional weight
                </Label>
                <p className="text-xs text-muted-foreground">
                  Charge the larger of actual and volumetric weight.
                </p>
              </div>
              <Switch
                id="dim-on"
                checked={form.dimensionalEnabled}
                onCheckedChange={(dimensionalEnabled) =>
                  setForm({ ...form, dimensionalEnabled })
                }
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id="max-quotable"
                label="Price online up to (kg)"
                hint="Heavier shipments get a “Request a quote” button. Empty: no limit."
                placeholder="No limit"
                value={form.maxQuotableKg}
                onChange={(v) => setForm({ ...form, maxQuotableKg: v })}
              />
              <div className="space-y-1.5">
                <Label
                  htmlFor="whatsapp"
                  className="text-[13px] font-semibold text-admin-strong"
                >
                  Support WhatsApp shown to customers
                </Label>
                <Input
                  id="whatsapp"
                  type="tel"
                  inputMode="tel"
                  placeholder="2348012345678"
                  value={form.whatsappNumber}
                  onChange={(e) =>
                    setForm({ ...form, whatsappNumber: e.target.value })
                  }
                />
                <p className="text-xs text-muted-foreground">
                  International format, digits only. Empty links to Contact page.
                </p>
              </div>
            </div>

            {error && (
              <div className="mls-note mls-note-danger" role="alert">
                <AlertTriangle aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <Can do="staff:write" fallback="disable">
                <Button type="submit" disabled={!settings || isPending}>
                  {isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Check className="size-4" />
                  )}
                  Save Momentum rates
                </Button>
              </Can>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-[2] min-w-[300px] flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>
                <Eye className="size-4 text-primary" />
                Preview · {laneMeta.title}
              </CardTitle>
              <CardDescription>Net price before VAT</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <Label
                    htmlFor="preview-kg"
                    className="text-[13px] font-semibold text-admin-strong"
                  >
                    Weight
                  </Label>
                  <strong className="font-bold tabular-nums text-admin-ink">
                    {previewKg || 0} kg
                  </strong>
                </div>
                <input
                  type="range"
                  min={1}
                  max={40}
                  step={0.5}
                  value={Math.min(40, Math.max(1, weightNum || 1))}
                  onChange={(e) => setPreviewKg(e.target.value)}
                  className="w-full accent-primary"
                  aria-label="Preview weight slider"
                />
                <Input
                  id="preview-kg"
                  type="number"
                  min={0.5}
                  step="any"
                  inputMode="decimal"
                  value={previewKg}
                  onChange={(e) => setPreviewKg(e.target.value)}
                />
              </div>

              {settings && activeLaneSettings ? (
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-[14px] border-2 border-primary bg-admin-tint p-3.5 text-sm">
                  {([false, true] as const).map((express) => {
                    const price = overLimit
                      ? null
                      : previewPrice(
                          activeLaneSettings,
                          weightNum,
                          settings.weightStepKg,
                          express,
                        );
                    const naira =
                      price !== null
                        ? convert(
                            price,
                            activeLaneSettings.chargeCurrency,
                            "NGN",
                            form,
                          )
                        : null;
                    return (
                      <div key={String(express)} className="contents">
                        <dt className="text-muted-foreground">
                          {express ? "Express" : "Standard"}
                        </dt>
                        <dd
                          className={
                            express
                              ? "text-right font-semibold tabular-nums text-admin-ink"
                              : "text-right text-lg font-bold tabular-nums text-admin-ink"
                          }
                        >
                          {overLimit
                            ? "Request a quote"
                            : activeLaneSettings.ratePerKg === null
                              ? "Not priced"
                              : price === null
                                ? express
                                  ? "On request"
                                  : "—"
                                : money(
                                    round2(price),
                                    activeLaneSettings.chargeCurrency,
                                  )}
                          {naira !== null && (
                            <span className="block text-xs font-normal text-muted-foreground">
                              ≈ {money(round2(naira), "NGN")}
                            </span>
                          )}
                        </dd>
                      </div>
                    );
                  })}
                  <dt className="border-t border-admin-line pt-1.5 text-xs text-muted-foreground">
                    Rule
                  </dt>
                  <dd className="border-t border-admin-line pt-1.5 text-right text-xs font-medium text-admin-strong">
                    {overLimit
                      ? `Above ${settings.maxQuotableKg} kg online limit`
                      : roundedKg < activeLaneSettings.minChargeableKg
                        ? `Under ${activeLaneSettings.minChargeableKg} kg minimum`
                        : `Rounded up to ${roundedKg} kg × per-kg rate`}
                  </dd>
                </dl>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Fix the fields to see a preview.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                <ArrowLeftRight className="size-4 text-primary" />
                Reference rates
              </CardTitle>
              <CardAction>
                <span className="text-xs text-muted-foreground">
                  Display only
                </span>
              </CardAction>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-muted-foreground">
                Used only to show equivalents and suggest prices when changing a
                route&apos;s currency. Never changes what customers pay.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  id="pln-per-eur"
                  label="Złoty per €1"
                  placeholder="e.g. 4.30"
                  value={form.plnPerEur}
                  onChange={(v) => setForm({ ...form, plnPerEur: v })}
                />
                <Field
                  id="ngn-per-eur"
                  label="Naira per €1"
                  placeholder="e.g. 1700"
                  value={form.ngnPerEur}
                  onChange={(v) => setForm({ ...form, ngnPerEur: v })}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}

/**
 * Momentum Logistics' own Nigeria <-> EU-27 service (W5): per route, the
 * currency customers pay in and the prices typed in it; reference rates and
 * the weight rules.
 */
export default function MomentumRatesPage() {
  const { data, isLoading } = useMomentumSettings();
  const { data: carriers } = useCarriers();
  const carrier = carriers?.find((c) => c.slug === "momentum");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[13px] font-medium text-muted-foreground">
            Finance
          </span>
          <h1 className="mt-0.5 flex items-center gap-2.5 text-[26px] leading-8 font-bold tracking-tight text-admin-ink">
            <Plane className="size-6 text-primary" />
            Momentum rates
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Prices for Momentum&apos;s own Nigeria ↔ EU service. Commission is
            off unless enabled in{" "}
            <Link
              href="/dashboard/commissions"
              className="font-semibold text-primary hover:underline"
            >
              Commissions
            </Link>
            .
          </p>
        </div>
        {carrier && (
          <div className="flex items-center gap-2.5 text-sm">
            <Badge variant={carrier.isActive ? "success" : "neutral"}>
              {carrier.isActive ? "Carrier active" : "Carrier inactive"}
            </Badge>
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/carriers">Carriers</Link>
            </Button>
          </div>
        )}
      </div>

      {carrier?.isConfigured === false && (
        <div className="mls-note mls-note-danger" role="alert">
          <AlertTriangle aria-hidden="true" />
          <span>
            The server this dashboard talks to is an older build that
            doesn&apos;t include Momentum, so Nigeria ↔ EU gets no prices even
            though it is active. Deploy the latest server build and reload.
          </span>
        </div>
      )}

      {carrier?.isActive === false && (
        <div className="mls-note mls-note-warn">
          <AlertTriangle aria-hidden="true" />
          <span>
            Momentum is switched off, so Nigeria ↔ EU customers are asked to
            contact you instead of seeing prices. Switch it on in Carriers.
          </span>
        </div>
      )}

      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="size-7 animate-spin text-primary" />
        </div>
      ) : data === null ? (
        <p className="text-sm text-muted-foreground">
          The server does not know Momentum rates yet. Deploy the latest
          mls-server build, then reload.
        </p>
      ) : data ? (
        <MomentumForm key={JSON.stringify(data)} initial={data} />
      ) : null}
    </div>
  );
}
