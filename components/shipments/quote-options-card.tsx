"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  AdminQuoteOption,
  AdminQuoteOptionLeg,
} from "@/types/admin-user-resources";
import { ArrowRight, Layers } from "lucide-react";

interface QuoteOptionsCardProps {
  /** The options the customer was shown; undefined on an older server. */
  options: AdminQuoteOption[] | undefined;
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
        <PriceRow label="Carrier price" amount={leg.carrierPrice} currency={leg.currency} />
        <PriceRow label="Markup" amount={leg.markup} currency={leg.currency} />
        <PriceRow label="VAT" amount={leg.vat} currency={leg.currency} />
        <PriceRow label="Leg total" amount={leg.total} currency={leg.currency} strong />
      </dl>
    </li>
  );
}

/**
 * Every option the customer was shown (Fastest, Balanced, Economy), each with
 * the carrier legs behind it, so staff can see exactly what was quoted.
 */
export default function QuoteOptionsCard({ options }: QuoteOptionsCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <Layers className="size-4 text-primary" />
          Options the customer saw ({options?.length ?? 0})
        </CardTitle>
      </CardHeader>
      <CardContent>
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
                      {option.kind === "hub"
                        ? `Via hub, ${option.legs.length} legs`
                        : "Direct"}
                    </Badge>
                    <Badge variant="outline">{days(option.transitDays)}</Badge>
                  </div>
                </div>

                <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
                  <PriceRow label="Carrier price" amount={option.carrierPrice} currency={option.currency} />
                  <PriceRow label="Markup" amount={option.markup} currency={option.currency} />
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

                {option.legs.length > 0 ? (
                  <ul className="space-y-2">
                    {option.legs.map((leg) => (
                      <LegRow key={leg.sequence} leg={leg} />
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    The legs for this option were not kept with the quote.
                  </p>
                )}
              </section>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No options were saved with this quote.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
