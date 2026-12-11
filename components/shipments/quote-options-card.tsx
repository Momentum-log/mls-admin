"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  AdminHubCentre,
  AdminQuoteOption,
  AdminQuoteOptionLeg,
  AdminUnusedRoute,
} from "@/types/admin-user-resources";
import { ArrowRight, Layers, SearchX } from "lucide-react";

interface QuoteOptionsCardProps {
  /** The options the customer was shown; undefined on an older server. */
  options: AdminQuoteOption[] | undefined;
  /** Routes priced but not shown, with why; absent on older leads. */
  unusedRoutes?: AdminUnusedRoute[];
  /** Short pickup place, for example "Berlin, DE". */
  pickup: string;
  /** Short drop-off place, for example "Lagos, NG". */
  dropoff: string;
}

const money = (amount: number | null, currency: string): string =>
  amount === null ? "—" : `${amount.toFixed(2)} ${currency}`;

const days = ({ min, max }: { min: number; max: number }): string =>
  min === max ? `${min} d` : `${min}–${max} d`;

/** One price row: label on the left, amount on the right. */
function PriceRow({
  label,
  amount,
  currency,
  strong = false,
}: {
  label: string;
  amount: number | null;
  currency: string;
  strong?: boolean;
}) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd
        className={`text-right tabular-nums ${
          strong ? "font-bold text-admin-ink" : "text-admin-strong"
        }`}
      >
        {money(amount, currency)}
      </dd>
    </>
  );
}

function LegRow({ leg }: { leg: AdminQuoteOptionLeg }) {
  return (
    <li className="space-y-1.5 rounded-lg border border-border bg-muted/40 p-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-admin-ink">
          Leg {leg.sequence}: {leg.carrier}
        </span>
        <span className="flex items-center gap-1 font-mono text-xs text-muted-foreground">
          {leg.fromCountry ?? "?"}
          <ArrowRight className="size-3" aria-label="to" />
          {leg.toCountry ?? "?"}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">
        {leg.service} · {days(leg.transitDays)}
      </p>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 text-xs">
        <PriceRow label="Carrier rate" amount={leg.carrierPrice} currency={leg.currency} />
        <PriceRow label="Commission" amount={leg.markup} currency={leg.currency} />
        <PriceRow label="VAT" amount={leg.vat} currency={leg.currency} />
        <PriceRow label="Leg total" amount={leg.total} currency={leg.currency} strong />
      </dl>
    </li>
  );
}

/**
 * Pickup, the Momentum centre, then drop-off, so a multi-leg quote reads as
 * one at a glance.
 */
function Journey({
  pickup,
  dropoff,
  via,
}: {
  pickup: string;
  dropoff: string;
  via?: AdminHubCentre;
}) {
  return (
    <ol
      aria-label="Journey"
      className="flex flex-wrap items-center gap-1.5 text-xs text-admin-strong"
    >
      <li>
        <span className="text-muted-foreground">Pickup</span> {pickup}
      </li>
      <li aria-hidden>
        <ArrowRight className="size-3 text-muted-foreground" />
      </li>
      <li>
        <span className="text-muted-foreground">Centre</span>{" "}
        {via ? `${via.name}, ${via.city} (${via.countryCode})` : "Momentum hub"}
      </li>
      <li aria-hidden>
        <ArrowRight className="size-3 text-muted-foreground" />
      </li>
      <li>
        <span className="text-muted-foreground">Drop-off</span> {dropoff}
      </li>
    </ol>
  );
}

function LegList({ legs }: { legs: AdminQuoteOptionLeg[] }) {
  if (legs.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        The legs for this route were not kept with the quote.
      </p>
    );
  }
  return (
    <ul className="space-y-2">
      {legs.map((leg) => (
        <LegRow key={leg.sequence} leg={leg} />
      ))}
    </ul>
  );
}

const routeBadge = (kind: "direct" | "hub", legCount: number): string =>
  kind === "hub" ? `Multi-leg, ${legCount} legs` : "Direct";

/**
 * Every option the customer was shown (Express, Economy, Ground), each with
 * the carrier legs behind it, then every route that was priced but not shown
 * and why. A multi-leg option names the Momentum centre between its legs.
 */
export default function QuoteOptionsCard({
  options,
  unusedRoutes,
  pickup,
  dropoff,
}: QuoteOptionsCardProps) {
  const unused = unusedRoutes ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <Layers className="size-4 text-primary" />
          Options the customer saw ({options?.length ?? 0})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {options?.length ? (
          <div className="space-y-3">
            {options.map((option) => (
              <section
                key={option.tier}
                aria-label={`${option.label} option`}
                className="space-y-2.5 rounded-xl border border-border bg-card p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-admin-ink">
                    {option.label}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={option.kind === "hub" ? "violet" : "neutral"}>
                      {routeBadge(option.kind, option.legs.length)}
                    </Badge>
                    <Badge variant="outline">{days(option.transitDays)}</Badge>
                  </div>
                </div>

                {option.kind === "hub" && (
                  <Journey pickup={pickup} dropoff={dropoff} via={option.via} />
                )}

                <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
                  <PriceRow label="Carrier rate" amount={option.carrierPrice} currency={option.currency} />
                  <PriceRow label="Commission" amount={option.markup} currency={option.currency} />
                  <PriceRow
                    label={
                      option.vatRatePercent === null
                        ? "VAT"
                        : `VAT (${option.vatRatePercent}%)`
                    }
                    amount={option.vat}
                    currency={option.currency}
                  />
                  <PriceRow label="Customer total" amount={option.total} currency={option.currency} strong />
                </dl>

                <LegList legs={option.legs} />
              </section>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No options were saved with this quote.
          </p>
        )}

        {unused.length > 0 && (
          <section aria-labelledby="unused-routes-title" className="space-y-2">
            <h3
              id="unused-routes-title"
              className="flex items-center gap-2 text-sm font-bold text-admin-ink"
            >
              <SearchX className="size-4 text-muted-foreground" />
              Searched but not shown ({unused.length})
            </h3>
            <ul className="space-y-2">
              {unused.map((route) => (
                <li
                  key={route.routingRef}
                  className="rounded-xl border border-dashed border-border bg-card"
                >
                  <details className="group">
                    <summary className="flex cursor-pointer list-none flex-col gap-1 p-3">
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-admin-ink">
                          {route.legs.map((leg) => leg.carrier).join(" + ") ||
                            route.routingRef}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Badge variant={route.kind === "hub" ? "violet" : "neutral"}>
                            {routeBadge(route.kind, route.legs.length)}
                          </Badge>
                          <Badge variant="outline">{days(route.transitDays)}</Badge>
                          <span className="text-xs font-bold tabular-nums text-admin-ink">
                            {money(route.total ?? route.net, route.currency)}
                          </span>
                        </span>
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {route.reason}
                      </span>
                    </summary>
                    <div className="space-y-2.5 border-t border-border p-3">
                      {route.kind === "hub" && (
                        <Journey pickup={pickup} dropoff={dropoff} via={route.via} />
                      )}
                      <LegList legs={route.legs} />
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        )}
      </CardContent>
    </Card>
  );
}
