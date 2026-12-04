"use client";

import { useState } from "react";
import {
  useBillingSettings,
  useFxStatus,
  useHiddenServices,
  useHideRules,
  useRefreshFxRates,
  useUpdateBillingEnforced,
  useUpdateFxSettings,
  useUpdateHiddenServices,
  useUpdateHideRules,
  useUpdateVatAlertSettings,
  useUpdateVatPolicy,
  useVatAlertSettings,
  useVatPolicy,
} from "@/hooks/admin/use-vat";
import { Can } from "@/components/auth/can";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { formatDate, formatDateTime } from "@/utils/format-date";
import type { FxStatus, HiddenServices, HideRateRules } from "@/types/vat";
import { AlertTriangle, Loader2, Plus, RefreshCw, X } from "lucide-react";

function Loading() {
  return <Loader2 className="size-5 animate-spin text-primary" />;
}

/** The rate quotes use right now, its source and date, and the controls for it. */
export function FxSection() {
  const { data, isLoading } = useFxStatus();
  if (isLoading || !data) return <Loading />;
  // Keyed on the saved values so the form resets after a save or refresh.
  return <FxPanel key={JSON.stringify(data.settings)} status={data} />;
}

function FxPanel({ status }: { status: FxStatus }) {
  const { settings, effective, history } = status;
  const { mutate: save, isPending } = useUpdateFxSettings();
  const { mutate: refresh, isPending: isRefreshing } = useRefreshFxRates();
  const [auto, setAuto] = useState(settings.autoEnabled);
  const [manual, setManual] = useState(
    settings.manualRate ? String(settings.manualRate.rate) : "",
  );
  const [buffer, setBuffer] = useState(String(settings.bufferPercent));

  const bufferValue = Number(buffer);
  const manualValue = Number(manual);
  const bufferValid =
    buffer !== "" &&
    Number.isFinite(bufferValue) &&
    bufferValue >= 0 &&
    bufferValue <= 20;
  const manualValid =
    auto ||
    (manual !== "" &&
      Number.isFinite(manualValue) &&
      manualValue > 0 &&
      manualValue <= 100);
  const latestNbp = history.find((row) => row.pair === "EURPLN");

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!bufferValid || !manualValid) return;
        save({
          autoEnabled: auto,
          bufferPercent: bufferValue,
          // Keep a typed manual rate on file while NBP is on, so switching back needs no retyping.
          ...(manual !== "" && Number.isFinite(manualValue) && manualValue > 0
            ? { manualRate: manualValue }
            : { manualRate: null }),
        });
      }}
    >
      <dl className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-background p-3.5 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">EUR/PLN in use</dt>
          <dd className="mt-0.5 flex items-center gap-1.5 font-bold tabular-nums text-admin-ink">
            <span>{effective.eurPln?.toFixed(4) ?? "No rate"}</span>
            <Badge variant={effective.source === "MANUAL" ? "warning" : "info"}>
              {effective.source === "MANUAL" ? "Manual" : "NBP"}
            </Badge>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Rate date</dt>
          <dd className="mt-0.5 font-semibold text-admin-ink">
            {effective.effectiveDate ? formatDate(effective.effectiveDate) : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Latest NBP EUR/PLN</dt>
          <dd className="mt-0.5 font-semibold tabular-nums text-admin-ink">
            {latestNbp
              ? `${latestNbp.mid.toFixed(4)} (${formatDate(latestNbp.effectiveDate)})`
              : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Latest NBP USD/PLN</dt>
          <dd className="mt-0.5 font-semibold tabular-nums text-admin-ink">
            {effective.usdPln?.toFixed(4) ?? "—"}
          </dd>
        </div>
      </dl>

      {effective.stale && (
        <div className="mls-note mls-note-warn" role="status">
          <AlertTriangle aria-hidden="true" />
          <span>
            The newest NBP rate is more than {effective.staleAfterDays} days old.
            Quotes use the last good rate until NBP answers again.
          </span>
        </div>
      )}

      <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-background p-3.5">
        <div>
          <Label htmlFor="fx-auto" className="font-semibold text-admin-ink">
            Use NBP rates automatically
          </Label>
          <p className="text-xs text-muted-foreground">
            Turn off to quote with the manual rate below.
          </p>
        </div>
        <Switch id="fx-auto" checked={auto} onCheckedChange={setAuto} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="fx-manual" className="text-[13px] font-semibold text-admin-strong">
            Manual EUR/PLN rate
          </Label>
          <Input
            id="fx-manual"
            type="number"
            min={0}
            max={100}
            step="0.0001"
            value={manual}
            disabled={auto}
            onChange={(e) => setManual(e.target.value)}
          />
          {settings.manualRate && (
            <p className="text-xs text-muted-foreground">
              Set {formatDateTime(settings.manualRate.setAt)}
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="fx-buffer" className="text-[13px] font-semibold text-admin-strong">
            EUR buffer (%)
          </Label>
          <Input
            id="fx-buffer"
            type="number"
            min={0}
            max={20}
            step="0.1"
            value={buffer}
            onChange={(e) => setBuffer(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Added to EUR prices only. PLN is never buffered.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Can do="staff:write" fallback="disable">
          <Button type="submit" disabled={!bufferValid || !manualValid || isPending}>
            {isPending && <Loader2 className="size-4 animate-spin" />}
            Save rate settings
          </Button>
        </Can>
        <Can do="staff:write" fallback="disable">
          <Button
            type="button"
            variant="outline"
            disabled={isRefreshing}
            onClick={() => refresh()}
          >
            {isRefreshing ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <RefreshCw className="size-4" />
            )}
            Refresh from NBP
          </Button>
        </Can>
      </div>

      {history.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-semibold text-primary">
            Recent NBP rates
          </summary>
          <ul className="mt-2 space-y-0.5 font-mono text-xs text-admin-strong">
            {history.map((row) => (
              <li key={`${row.pair}-${row.effectiveDate}-${row.source}`}>
                {formatDate(row.effectiveDate)} · {row.pair} · {row.mid.toFixed(4)}
              </li>
            ))}
          </ul>
        </details>
      )}
    </form>
  );
}

export function HiddenServicesSection() {
  const { data, isLoading } = useHiddenServices();
  if (isLoading || !data) return <Loading />;
  return <HiddenServicesEditor key={JSON.stringify(data)} initial={data} />;
}

function HiddenServicesEditor({ initial }: { initial: HiddenServices }) {
  const { mutate: save, isPending } = useUpdateHiddenServices();
  const [hidden, setHidden] = useState<HiddenServices>(initial);
  const [carrier, setCarrier] = useState("");
  const [service, setService] = useState("");

  const entries = Object.entries(hidden).flatMap(([slug, codes]) =>
    codes.map((code) => ({ slug, code })),
  );
  const dirty = JSON.stringify(hidden) !== JSON.stringify(initial);
  const canAdd = carrier.trim() !== "" && service.trim() !== "";

  const remove = (slug: string, code: string) =>
    setHidden((h) =>
      Object.fromEntries(
        Object.entries(h)
          .map(
            ([key, codes]) =>
              [key, key === slug ? codes.filter((c) => c !== code) : codes] as const,
          )
          .filter(([, codes]) => codes.length > 0),
      ),
    );

  return (
    <div className="space-y-4">
      <ul className="flex flex-wrap gap-2">
        {entries.length === 0 && (
          <li className="text-sm text-muted-foreground">No services hidden.</li>
        )}
        {entries.map(({ slug, code }) => (
          <li
            key={`${slug}-${code}`}
            className="inline-flex items-center gap-1 rounded-full border border-border bg-muted py-1 pr-1 pl-3 font-mono text-xs text-admin-ink"
          >
            {slug} · {code}
            <Can do="staff:write" fallback="disable">
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="size-6 rounded-full"
                aria-label={`Show ${code} for ${slug} again`}
                onClick={() => remove(slug, code)}
              >
                <X className="size-3.5" />
              </Button>
            </Can>
          </li>
        ))}
      </ul>

      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!canAdd) return;
          const slug = carrier.trim().toLowerCase();
          const code = service.trim().toUpperCase();
          setHidden((h) => ({
            ...h,
            [slug]: Array.from(new Set([...(h[slug] ?? []), code])),
          }));
          setCarrier("");
          setService("");
        }}
      >
        <div className="space-y-1">
          <Label htmlFor="hide-carrier" className="text-xs font-semibold text-admin-strong">
            Carrier
          </Label>
          <Input
            id="hide-carrier"
            className="w-28"
            placeholder="fedex"
            value={carrier}
            onChange={(e) => setCarrier(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="hide-service" className="text-xs font-semibold text-admin-strong">
            Service code
          </Label>
          <Input
            id="hide-service"
            className="w-56 font-mono"
            placeholder="INTERNATIONAL_FIRST"
            value={service}
            onChange={(e) => setService(e.target.value)}
          />
        </div>
        <Can do="staff:write" fallback="disable">
          <Button type="submit" variant="outline" disabled={!canAdd}>
            <Plus className="size-4" />
            Hide
          </Button>
        </Can>
      </form>
      <p className="text-xs text-muted-foreground">
        Use the carrier&apos;s service code, not its display name. Quotes stop showing
        hidden services straight away; bookings already made are unaffected.
      </p>

      <Can do="staff:write" fallback="disable">
        <Button disabled={!dirty || isPending} onClick={() => save(hidden)}>
          {isPending && <Loader2 className="size-4 animate-spin" />}
          Save hidden services
        </Button>
      </Can>
    </div>
  );
}

export function VatAlertsSection() {
  const { data, isLoading } = useVatAlertSettings();
  if (isLoading || !data) return <Loading />;
  return <VatAlertsForm key={data.emails.join(",")} initial={data.emails} />;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function VatAlertsForm({ initial }: { initial: string[] }) {
  const { mutate: save, isPending } = useUpdateVatAlertSettings();
  const [text, setText] = useState(initial.join(", "));
  const emails = text.split(/[,\s]+/).filter(Boolean);
  const valid = emails.length <= 20 && emails.every((e) => EMAIL.test(e));

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) save(emails);
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="vat-alert-emails" className="text-[13px] font-semibold text-admin-strong">
          Recipients (comma separated)
        </Label>
        <Input
          id="vat-alert-emails"
          value={text}
          placeholder="accountant@example.com"
          onChange={(e) => setText(e.target.value)}
        />
        {!valid && (
          <p className="text-xs font-medium text-danger-fg">
            Check the email addresses.
          </p>
        )}
      </div>
      <Can do="staff:write" fallback="disable">
        <Button type="submit" disabled={!valid || isPending}>
          {isPending && <Loader2 className="size-4 animate-spin" />}
          Save recipients
        </Button>
      </Can>
    </form>
  );
}

/** The billing-details switch, the registry status, and the dormant address-proof setting. */
export function BillingSection() {
  const { data, isLoading } = useBillingSettings();
  const { mutate: setEnforced, isPending } = useUpdateBillingEnforced();
  const { data: vatPolicy } = useVatPolicy();
  const { mutate: saveVatPolicy, isPending: isSavingPolicy } = useUpdateVatPolicy();
  if (isLoading || !data) return <Loading />;

  const outages = Object.entries(data.registries).filter(([, r]) => r.outage);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-background p-3.5">
        <div>
          <Label htmlFor="billing-enforced" className="font-semibold text-admin-ink">
            Require billing details before booking
          </Label>
          <p className="text-xs text-muted-foreground">
            Turn on once the customer app collects billing details. While off,
            orders go through as private customers.
          </p>
        </div>
        <Can do="staff:write" fallback="disable">
          <Switch
            id="billing-enforced"
            checked={data.settings.enforced}
            disabled={isPending}
            onCheckedChange={setEnforced}
          />
        </Can>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-background p-3.5">
        <div className="space-y-0.5">
          <Label htmlFor="rc-vies-policy" className="font-semibold text-admin-ink">
            When VIES is inactive on a Reverse-Charge (RC) order
          </Label>
          <p className="text-xs text-muted-foreground">
            Default holds the invoice and flags the order in VAT reviews so staff
            can re-check VIES, convert to B2C, or override.
          </p>
        </div>
        <Can do="staff:write" fallback="disable">
          <Select
            value={vatPolicy?.rcViesInvalidAction ?? "HOLD_FOR_REVIEW"}
            disabled={isSavingPolicy}
            onValueChange={(value) =>
              saveVatPolicy({
                rcViesInvalidAction: value as "HOLD_FOR_REVIEW" | "FALLBACK_B2C",
              })
            }
          >
            <SelectTrigger id="rc-vies-policy" className="w-[220px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="HOLD_FOR_REVIEW">Hold invoice for review</SelectItem>
              <SelectItem value="FALLBACK_B2C">Fallback to B2C automatically</SelectItem>
            </SelectContent>
          </Select>
        </Can>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-xl border border-dashed border-border bg-background p-3.5 opacity-75">
        <div>
          <Label htmlFor="billing-proof" className="font-semibold text-admin-ink">
            Proof of address
          </Label>
          <p className="text-xs text-muted-foreground">
            Not available yet. The client chose no uploads and no manual approval
            for now, so this cannot be switched on.
          </p>
        </div>
        <Switch
          id="billing-proof"
          checked={data.settings.addressProofRequired}
          disabled
        />
      </div>

      <div className="space-y-2 text-sm">
        <p className="font-semibold text-admin-ink">Tax ID registries</p>
        {(["BIALA_LISTA", "VIES"] as const).map((name) => {
          const outage = data.registries[name].outage;
          return (
            <div
              key={name}
              className="flex items-center justify-between gap-2 rounded-lg border border-admin-line-soft bg-card px-3 py-2 text-admin-strong"
            >
              <span>{name === "BIALA_LISTA" ? "Biała lista (PL)" : "VIES (EU)"}</span>
              {outage ? (
                <Badge variant="danger">
                  Down since {formatDateTime(outage.since)}
                </Badge>
              ) : (
                <Badge variant="success">Reachable</Badge>
              )}
            </div>
          );
        })}
        {outages.length > 0 && (
          <p className="text-xs text-muted-foreground">
            Orders from business customers are held until the registry answers or
            staff resolve them in VAT Review.
          </p>
        )}
      </div>
    </div>
  );
}

/** Hide slow or expensive-looking options by transit time or a name keyword. */
export function HideRulesSection() {
  const { data, isLoading } = useHideRules();
  if (isLoading || !data) return <Loading />;
  return <HideRulesEditor key={JSON.stringify(data)} initial={data} />;
}

function HideRulesEditor({ initial }: { initial: HideRateRules }) {
  const { mutate: save, isPending } = useUpdateHideRules();
  const [days, setDays] = useState(initial.maxTransitDays?.toString() ?? "");
  const [keywords, setKeywords] = useState<string[]>(initial.keywords);
  const [keyword, setKeyword] = useState("");

  const parsedDays = days.trim() === "" ? null : Number(days);
  const daysValid =
    parsedDays === null ||
    (Number.isInteger(parsedDays) && parsedDays >= 1 && parsedDays <= 90);
  const dirty =
    parsedDays !== initial.maxTransitDays ||
    JSON.stringify(keywords) !== JSON.stringify(initial.keywords);

  const addKeyword = (): void => {
    const next = keyword.trim();
    if (!next) return;
    setKeywords((k) => Array.from(new Set([...k, next])));
    setKeyword("");
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="hide-days" className="text-[13px] font-semibold text-admin-strong">
          Hide options slower than (days)
        </Label>
        <Input
          id="hide-days"
          type="number"
          min={1}
          max={90}
          className="w-32"
          placeholder="Off"
          value={days}
          onChange={(e) => setDays(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          Options whose longest estimate is above this are not shown. Leave empty
          to turn off.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="hide-keyword" className="text-[13px] font-semibold text-admin-strong">
          Hide options whose name contains
        </Label>
        <ul className="flex flex-wrap gap-2">
          {keywords.length === 0 && (
            <li className="text-sm text-muted-foreground">No keywords.</li>
          )}
          {keywords.map((k) => (
            <li
              key={k}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-muted py-1 pr-1 pl-3 text-xs font-medium text-admin-ink"
            >
              {k}
              <Can do="staff:write" fallback="disable">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  className="size-6 rounded-full"
                  aria-label={`Remove keyword ${k}`}
                  onClick={() => setKeywords((all) => all.filter((x) => x !== k))}
                >
                  <X className="size-3.5" />
                </Button>
              </Can>
            </li>
          ))}
        </ul>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            addKeyword();
          }}
        >
          <Input
            id="hide-keyword"
            className="w-56"
            placeholder="economy"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <Can do="staff:write" fallback="disable">
            <Button type="submit" variant="outline" disabled={!keyword.trim()}>
              <Plus className="size-4" />
              Add
            </Button>
          </Can>
        </form>
      </div>

      <Can do="staff:write" fallback="disable">
        <Button
          disabled={!dirty || !daysValid || isPending}
          onClick={() => save({ maxTransitDays: parsedDays, keywords })}
        >
          {isPending && <Loader2 className="size-4 animate-spin" />}
          Save
        </Button>
      </Can>
      {!daysValid && (
        <p className="text-xs font-medium text-danger-fg">
          Enter a whole number from 1 to 90.
        </p>
      )}
    </div>
  );
}
