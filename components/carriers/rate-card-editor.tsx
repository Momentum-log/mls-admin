import { useRef, useState } from "react";
import {
  AlertTriangle,
  Download,
  Info,
  Loader2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useRateCard, useReplaceRateCard } from "@/hooks/carriers/use-carriers";
import { useCan } from "@/components/auth/can";
import {
  parseRateCardCsv,
  rateCardToCsv,
  type ParsedRateCard,
} from "@/lib/rate-card-csv";
import type { RateCardRow } from "@/types/carriers";

interface RateCardEditorProps {
  slug: string;
  carrierName: string;
}

/** Rows shown before "Show all", so a long card does not stretch the sheet. */
const PREVIEW_ROWS = 50;

/** Example bands in the Momentum template: edit the prices, add bands. */
const MOMENTUM_TEMPLATE: RateCardRow[] = [
  {
    originCountry: "NG",
    destCountry: "EU",
    serviceCode: "MOMENTUM_STANDARD",
    serviceName: "Momentum Door to Door",
    maxWeightKg: 5,
    priceNet: 0,
    currency: "EUR",
  },
  {
    originCountry: "NG",
    destCountry: "EU",
    serviceCode: "MOMENTUM_STANDARD",
    serviceName: "Momentum Door to Door",
    maxWeightKg: 10,
    priceNet: 0,
    currency: "EUR",
  },
  {
    originCountry: "EU",
    destCountry: "NG",
    serviceCode: "MOMENTUM_STANDARD",
    serviceName: "Momentum Door to Door",
    maxWeightKg: 5,
    priceNet: 0,
    currency: "EUR",
  },
];

/**
 * The contract price list for a carrier with no rates API (DPD), or
 * Momentum's optional weight bands.
 *
 * Staff import the whole list as CSV and save it in one go; the server
 * replaces the previous card. Each parcel is priced on the smallest band that
 * holds it, and a parcel heavier than a service's top band means that service
 * is not offered.
 */
export default function RateCardEditor({
  slug,
  carrierName,
}: RateCardEditorProps) {
  const { data: saved, isPending, error } = useRateCard(slug);
  const { mutate: save, isPending: isSaving } = useReplaceRateCard(slug);
  const { can } = useCan();
  const canEdit = can("carrier:write");

  const fileInput = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<ParsedRateCard | null>(null);
  const [showAll, setShowAll] = useState(false);

  const rows: RateCardRow[] = draft?.rows ?? saved ?? [];
  const visible = showAll ? rows : rows.slice(0, PREVIEW_ROWS);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setDraft(parseRateCardCsv(await file.text()));
    setShowAll(false);
    if (fileInput.current) fileInput.current.value = "";
  };

  const handleDownload = () => {
    const template = slug === "momentum" ? MOMENTUM_TEMPLATE : [];
    const blob = new Blob([rateCardToCsv(saved?.length ? saved : template)], {
      type: "text/csv",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${slug.toUpperCase()}-RATE-CARD.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h3 className="text-sm font-bold text-admin-ink">
          {carrierName} rate card
        </h3>
        {slug === "momentum" ? (
          <div className="space-y-1 text-xs text-muted-foreground">
            <p>
              Optional weight bands, on top of the per-kg prices on the Momentum
              Rates page. Each row is the price of the{" "}
              <strong className="text-admin-strong">whole shipment</strong> up
              to its weight (net of VAT). Above the top band the per-kg price
              applies.
            </p>
            <p>
              Routes:{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-admin-strong">
                NG
              </code>{" "}
              to{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-admin-strong">
                EU
              </code>{" "}
              (every EU country) or one country code, or the reverse. Services:{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-admin-strong">
                MOMENTUM_STANDARD
              </code>
              ,{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-admin-strong">
                MOMENTUM_EXPRESS
              </code>
              . Currency must match what that direction charges on the Momentum
              Rates page.
            </p>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            {carrierName} has no rates API, so quotes use this price list (net
            of VAT). Each row prices parcels up to its weight, above the
            previous row of the same service and lane.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInput}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          aria-label="Rate card CSV file"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        {canEdit && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInput.current?.click()}
          >
            <Upload className="size-3.5" />
            Import CSV
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleDownload}
          disabled={isPending}
        >
          <Download className="size-3.5" />
          {saved && saved.length > 0 ? "Download card" : "Template"}
        </Button>
        <span className="text-xs text-muted-foreground">
          Import replaces the whole card.
        </span>
      </div>

      {draft && (
        <div
          className={`mls-note flex-col items-stretch ${
            draft.errors.length > 0 ? "mls-note-danger" : "mls-note-info"
          }`}
        >
          {draft.errors.length > 0 ? (
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-bold">
                  {draft.errors.length} line(s) could not be read. Nothing was
                  saved.
                </p>
                <ul className="mt-1 max-h-32 list-disc space-y-0.5 overflow-y-auto pl-4 font-normal">
                  {draft.errors.map((message) => (
                    <li key={message}>{message}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2.5">
              <Info className="mt-0.5 size-4 shrink-0" />
              <span>
                <strong>{draft.rows.length} rows read.</strong> Saving replaces
                the current {saved?.length ?? 0}.
              </span>
            </div>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              disabled={
                isSaving ||
                draft.errors.length > 0 ||
                draft.rows.length === 0
              }
              onClick={() =>
                save(draft.rows, { onSuccess: () => setDraft(null) })
              }
            >
              {isSaving && <Loader2 className="size-3.5 animate-spin" />}
              Save rate card
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setDraft(null)}
            >
              Discard
            </Button>
          </div>
        </div>
      )}

      {isPending ? (
        <div className="py-8 text-center">
          <Loader2 className="mx-auto size-5 animate-spin text-brand-blue" />
        </div>
      ) : error ? (
        <div className="mls-note mls-note-danger">
          <AlertTriangle />
          <span>Could not load the rate card.</span>
        </div>
      ) : rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-background/60 p-6 text-center text-xs text-muted-foreground">
          No rates yet, so {carrierName} is not quoted. Download the template,
          fill it in from the contract price list, and import it.
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lane</TableHead>
                <TableHead>Service</TableHead>
                <TableHead numeric>Up to kg</TableHead>
                <TableHead numeric>Net price</TableHead>
                <TableHead numeric>Days</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((row) => (
                <TableRow
                  key={`${row.originCountry}-${row.destCountry}-${row.serviceCode}-${row.maxWeightKg}`}
                >
                  <TableCell className="font-mono text-xs text-admin-ink">
                    {row.originCountry} → {row.destCountry}
                  </TableCell>
                  <TableCell className="text-xs text-admin-strong">
                    {row.serviceName}
                  </TableCell>
                  <TableCell numeric className="text-xs text-admin-strong">
                    {row.maxWeightKg}
                  </TableCell>
                  <TableCell
                    numeric
                    className="text-xs font-semibold text-admin-ink"
                  >
                    {row.priceNet.toFixed(2)} {row.currency}
                  </TableCell>
                  <TableCell numeric className="text-xs text-muted-foreground">
                    {row.transitDaysMin !== undefined &&
                    row.transitDaysMax !== undefined
                      ? row.transitDaysMin === row.transitDaysMax
                        ? row.transitDaysMin
                        : `${row.transitDaysMin}–${row.transitDaysMax}`
                      : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {rows.length > PREVIEW_ROWS && (
            <div className="border-t border-admin-line-soft bg-background p-2 text-center">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowAll(!showAll)}
              >
                {showAll ? "Show fewer" : `Show all ${rows.length} rows`}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
