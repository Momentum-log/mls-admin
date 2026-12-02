"use client";

import { useState } from "react";
import {
  useMultiLegShipments,
  useConfirmHubArrival,
  useCreateLegTwo,
} from "@/hooks/admin/use-multi-leg";
import { parseRepriceError } from "@/lib/api/admin/multi-leg";
import type { MultiLegShipment, RepriceDetails } from "@/types/multi-leg";
import RepriceDialog from "@/components/multi-leg/reprice-dialog";
import MultiLegDetailSheet from "@/components/multi-leg/multi-leg-detail-sheet";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import CopyButton from "@/components/ui/copy-button";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ChevronRight,
  GitBranch,
  Loader2,
  PackageCheck,
  RefreshCw,
  Truck,
  Warehouse,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { cn } from "@/lib/utils";

/** The two states the queue exists to clear. */
const QUEUE_FILTERS = [
  { value: "DEFAULT", label: "Waiting on ops" },
  { value: "AWAITING_HUB_CONFIRMATION", label: "Awaiting hub confirmation" },
  { value: "LEG2_PENDING", label: "Leg 2 pending" },
  { value: "LEG2_CREATED", label: "Leg 2 created" },
];

/**
 * Multi-leg operations queue.
 *
 * Hub-routed shipments stop here twice: once when leg 1 reaches the sorting
 * centre and a human must confirm the parcel physically arrived, and again
 * when leg 2 needs creating.
 */
export default function MultiLegPage() {
  const [filter, setFilter] = useState("DEFAULT");
  const { data, isLoading, refetch, isFetching } = useMultiLegShipments(
    filter === "DEFAULT" ? undefined : filter,
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<MultiLegShipment | null>(
    null,
  );
  const [repriceDetails, setRepriceDetails] = useState<RepriceDetails | null>(
    null,
  );
  const [repriceTarget, setRepriceTarget] = useState<string | null>(null);

  const { mutate: confirmArrival, isPending: isConfirming } =
    useConfirmHubArrival();
  const { mutate: createLeg2, isPending: isCreatingLeg2 } = useCreateLegTwo();

  const shipments = data?.shipments ?? [];

  /**
   * Attempts leg 2. A 409 carrying both prices is routed into the re-pricing
   * dialog instead of being reported as a failure; anything else is a genuine
   * error and gets a toast.
   */
  const attemptLegTwo = (id: string, acceptRepricing = false) => {
    createLeg2(
      { id, acceptRepricing },
      {
        onSuccess: () => {
          setRepriceDetails(null);
          setRepriceTarget(null);
        },
        onError: (error) => {
          const reprice = parseRepriceError(error);
          if (reprice) {
            setRepriceTarget(id);
            setRepriceDetails(reprice);
            return;
          }
          toast.error(getApiErrorMessage(error, "Could not create leg 2"));
        },
      },
    );
  };

  /** Currency & tracking number for the reprice dialog. */
  const repriceShipment = shipments.find((s) => s.id === repriceTarget);
  const repriceCurrency =
    repriceShipment?.legs.find((l) => l.sequence === 2)?.currency ?? "PLN";

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[13px] font-medium text-muted-foreground">
            Operations
          </span>
          <h1 className="flex items-center gap-2.5 text-[26px] leading-8 font-bold tracking-[-0.02em] text-admin-ink">
            <GitBranch className="size-6 text-primary" />
            Multi-leg operations
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Hub-routed shipments: confirm the parcel reached the sorting centre,
            then create leg 2 to the final carrier.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-[240px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {QUEUE_FILTERS.map((f) => (
                <SelectItem key={f.value} value={f.value}>
                  {f.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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

      {/* Queue table */}
      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[200px]">Tracking #</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Legs</TableHead>
              <TableHead className="w-[200px] text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-56 text-center">
                  <Loader2 className="mx-auto size-7 animate-spin text-primary" />
                </TableCell>
              </TableRow>
            ) : shipments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-56 text-center">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <Warehouse className="size-10 opacity-25" />
                    <p className="font-medium">Nothing waiting.</p>
                    <p className="text-sm">
                      Hub-routed shipments appear here when they reach the
                      sorting centre.
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              shipments.map((shipment) => {
                const leg1 = shipment.legs.find((l) => l.sequence === 1);
                const leg2 = shipment.legs.find((l) => l.sequence === 2);

                const leg1Done =
                  shipment.shipmentStatus === "LEG2_PENDING" ||
                  shipment.shipmentStatus === "LEG2_CREATED";
                const leg2Done = Boolean(leg2?.trackingNumber);

                return (
                  <TableRow
                    key={shipment.id}
                    data-state={selectedId === shipment.id ? "selected" : undefined}
                    className="group cursor-pointer"
                    onClick={() => setSelectedId(shipment.id)}
                  >
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedId(shipment.id)}
                          className="font-mono text-[13px] font-bold text-primary hover:text-brand-blue-hover hover:underline"
                        >
                          {shipment.customTrackingNumber}
                        </button>
                        <CopyButton
                          text={shipment.customTrackingNumber}
                          className="size-6 opacity-60 transition-opacity group-hover:opacity-100"
                        />
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm font-semibold text-admin-ink">
                        {shipment.customer?.name}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {shipment.customer?.email}
                      </span>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={shipment.shipmentStatus} small />
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={leg1Done ? "success" : "warning"}>
                          Leg 1 · {leg1?.carrierCode ?? "—"}
                          {leg1Done ? " ✓" : ""}
                        </Badge>
                        <ChevronRight className="size-3.5 text-muted-foreground" />
                        <Badge variant={leg2Done ? "success" : "neutral"}>
                          Leg 2 ·{" "}
                          {leg2Done
                            ? `${leg2?.carrierCode ?? "created"} ✓`
                            : "not created"}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell
                      className="text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {shipment.canConfirmArrival && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setConfirmTarget(shipment)}
                          disabled={isConfirming}
                        >
                          <PackageCheck className="size-3.5" />
                          Confirm arrival
                        </Button>
                      )}
                      {shipment.canCreateLegTwo && (
                        <Button
                          size="sm"
                          onClick={() => attemptLegTwo(shipment.id)}
                          disabled={isCreatingLeg2}
                        >
                          <Truck className="size-3.5" />
                          Create leg 2
                        </Button>
                      )}
                      {!shipment.canConfirmArrival &&
                        !shipment.canCreateLegTwo && (
                          <span className="text-[13px] text-muted-foreground">
                            Tracking
                          </span>
                        )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        {data && (
          <div className="border-t border-admin-line-soft px-4 py-2.5 text-[13px] font-medium text-admin-subtle">
            {data.count} shipment{data.count !== 1 ? "s" : ""} in queue
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={!!confirmTarget}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
        title="Confirm the parcel is at the centre?"
        description={`Only confirm once ${confirmTarget?.customTrackingNumber} has physically been seen at the sorting centre. Confirming lets leg 2 be created, which dispatches a courier — doing that early sends one to collect a parcel that has not arrived.`}
        confirmLabel="Confirm Arrival"
        isLoading={isConfirming}
        onConfirm={() => {
          if (!confirmTarget) return;
          confirmArrival(confirmTarget.id, {
            onSettled: () => setConfirmTarget(null),
          });
        }}
      />

      <RepriceDialog
        open={!!repriceDetails}
        onOpenChange={(open) => {
          if (!open) {
            setRepriceDetails(null);
            setRepriceTarget(null);
          }
        }}
        trackingNumber={repriceShipment?.customTrackingNumber}
        details={repriceDetails}
        currency={repriceCurrency}
        isLoading={isCreatingLeg2}
        onAccept={() => {
          if (repriceTarget) attemptLegTwo(repriceTarget, true);
        }}
      />

      <MultiLegDetailSheet
        shipmentId={selectedId}
        open={!!selectedId}
        onOpenChange={(open) => !open && setSelectedId(null)}
      />
    </div>
  );
}
