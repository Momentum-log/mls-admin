"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Clock,
  FileText,
  Info,
  Loader2,
  RefreshCw,
  Upload,
} from "lucide-react";
import {
  useFulfilmentQueue,
  useFulfilmentSettings,
  useUpdateFulfilmentSettings,
} from "@/hooks/admin/use-fulfilment";
import { PrepareLabelSheet } from "@/components/fulfilment/prepare-label-sheet";
import { handoverText, waitingText } from "@/components/fulfilment/format";
import { Can } from "@/components/auth/can";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import CopyButton from "@/components/ui/copy-button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/utils/format-currency";
import type { FulfilmentQueueShipment } from "@/types/fulfilment";

function BusinessHoursForm({
  saved,
  isSaving,
  onSave,
}: {
  saved: string;
  isSaving: boolean;
  onSave: (value: string) => void;
}) {
  const [hours, setHours] = useState(saved);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="max-w-md grow space-y-1.5">
        <Label
          htmlFor="business-hours"
          className="text-[13px] font-semibold text-admin-strong"
        >
          Business hours (shown to customers)
        </Label>
        <Input
          id="business-hours"
          value={hours}
          onChange={(e) => setHours(e.target.value)}
          placeholder="Monday to Friday, 8:00 to 17:00"
          maxLength={120}
        />
      </div>
      <Can do="staff:write" fallback="disable">
        <Button
          variant="outline"
          disabled={isSaving || hours.trim() === saved}
          onClick={() => onSave(hours.trim())}
        >
          Save hours
        </Button>
      </Can>
    </div>
  );
}

/**
 * The business hours customers are told. Which carriers are manual is set on
 * the Carriers page (Fulfilment), one place for every carrier.
 */
function ManualModeCard() {
  const { data: settings } = useFulfilmentSettings();
  const { mutate: save, isPending } = useUpdateFulfilmentSettings();

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="mls-note mls-note-info">
          <Info />
          <span>
            Which carriers come here is set on the{" "}
            <Link
              href="/dashboard/carriers"
              className="font-bold underline underline-offset-2"
            >
              Carriers
            </Link>{" "}
            page: press <strong>Fulfilment</strong>, choose Manual and tick the
            carriers. Momentum is always manual.
          </span>
        </div>

        {/* Keyed so the field resets to the saved value once it loads. */}
        <BusinessHoursForm
          key={settings?.businessHours ?? ""}
          saved={settings?.businessHours ?? ""}
          isSaving={isPending}
          onSave={(value) => save({ businessHours: value || null })}
        />
      </CardContent>
    </Card>
  );
}

/**
 * Labels to prepare: paid shipments in manual mode. Staff book each one on the
 * carrier's own website, then upload the label PDF and tracking number here.
 */
export default function FulfilmentPage() {
  const { data, isLoading, isFetching, refetch } = useFulfilmentQueue();
  const shipments = useMemo(() => data?.shipments ?? [], [data?.shipments]);
  const [carrierFilter, setCarrierFilter] = useState<string>("ALL");

  // A link from the shipment sheet (?shipment=<id>) opens that shipment.
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    typeof window === "undefined"
      ? null
      : new URLSearchParams(window.location.search).get("shipment"),
  );
  const selected: FulfilmentQueueShipment | null =
    shipments.find((s) => s.id === selectedId) ?? null;

  const carriers = useMemo(() => {
    const names = new Set<string>();
    for (const s of shipments) {
      if (s.carrier?.name) names.add(s.carrier.name);
    }
    return Array.from(names).sort();
  }, [shipments]);

  const filtered = useMemo(() => {
    if (carrierFilter === "ALL") return shipments;
    return shipments.filter((s) => s.carrier?.name === carrierFilter);
  }, [shipments, carrierFilter]);

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[13px] font-medium text-muted-foreground">
            Operations
          </span>
          <h1 className="flex flex-wrap items-center gap-2.5 text-[26px] leading-8 font-bold tracking-[-0.02em] text-admin-ink">
            <FileText className="size-6 text-primary" />
            <span>Labels to prepare</span>
            <Badge
              variant={shipments.length > 0 ? "warning" : "neutral"}
              className="h-[26px] px-2.5 text-[13px]"
            >
              {shipments.length} waiting
            </Badge>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Paid shipments on manual-fulfilment carriers, oldest first.
            Customers are told labels are prepared within business hours.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {carriers.length > 1 && (
            <div
              className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-muted p-1"
              role="tablist"
              aria-label="Filter by carrier"
            >
              <button
                type="button"
                role="tab"
                aria-selected={carrierFilter === "ALL"}
                onClick={() => setCarrierFilter("ALL")}
                className={cn(
                  "inline-flex h-[34px] items-center rounded-[9px] px-3 text-[13px] font-semibold transition-colors",
                  carrierFilter === "ALL"
                    ? "bg-card text-primary shadow-xs"
                    : "text-admin-strong hover:text-admin-ink",
                )}
              >
                All carriers
              </button>
              {carriers.map((name) => (
                <button
                  key={name}
                  type="button"
                  role="tab"
                  aria-selected={carrierFilter === name}
                  onClick={() => setCarrierFilter(name)}
                  className={cn(
                    "inline-flex h-[34px] items-center rounded-[9px] px-3 text-[13px] font-semibold transition-colors",
                    carrierFilter === name
                      ? "bg-card text-primary shadow-xs"
                      : "text-admin-strong hover:text-admin-ink",
                  )}
                >
                  {name}
                </button>
              ))}
            </div>
          )}

          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw
              className={cn("size-4", isFetching && "animate-spin")}
            />
            Refresh
          </Button>
        </div>
      </div>

      <ManualModeCard />

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Waiting</TableHead>
              <TableHead>Tracking #</TableHead>
              <TableHead>Carrier</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Route</TableHead>
              <TableHead>Handover</TableHead>
              <TableHead numeric>Paid</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="h-32 text-center">
                  <Loader2 className="mx-auto size-6 animate-spin text-primary" />
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="h-32 text-center text-muted-foreground"
                >
                  Nothing to prepare. New manual shipments appear here, and
                  staff are emailed.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((s) => {
                const waitVariant =
                  s.hoursWaiting >= 12
                    ? "danger"
                    : s.hoursWaiting >= 4
                      ? "warning"
                      : "neutral";
                return (
                  <TableRow
                    key={s.id}
                    data-state={selectedId === s.id ? "selected" : undefined}
                  >
                    <TableCell>
                      <Badge variant={waitVariant} className="gap-1">
                        <Clock className="size-3" />
                        {waitingText(s.hoursWaiting)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <span className="font-mono text-[13px] font-bold text-admin-ink">
                          {s.customTrackingNumber}
                        </span>
                        <CopyButton
                          text={s.customTrackingNumber}
                          tooltipText="Copy tracking #"
                        />
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold text-admin-ink">
                        {s.carrier.name}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {s.serviceName}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold text-admin-ink">
                        {s.user.name}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {s.user.email}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-medium text-admin-ink">
                      {s.pickupAddress.countryCode} →{" "}
                      {s.dropoffAddress.countryCode}
                    </TableCell>
                    <TableCell className="max-w-48 text-xs text-admin-strong">
                      {handoverText(s.handoverPreference)}
                    </TableCell>
                    <TableCell numeric className="font-semibold text-admin-ink">
                      {formatCurrency(s.currency, s.actualPrice)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" onClick={() => setSelectedId(s.id)}>
                        <Upload className="size-3.5" />
                        Prepare
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      <PrepareLabelSheet
        shipment={selected}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      />
    </div>
  );
}
