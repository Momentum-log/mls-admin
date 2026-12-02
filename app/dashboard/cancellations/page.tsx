"use client";

import { useState } from "react";
import Link from "next/link";
import {
  useApproveCancellation,
  useCancellationRequests,
  useRejectCancellation,
} from "@/hooks/admin/use-cancellations";
import type {
  CancellationRequest,
  CancellationStatus,
} from "@/types/cancellation";
import { getApiErrorMessage, hasStatus } from "@/lib/api-error";
import { formatCurrency } from "@/utils/format-currency";
import { formatDateTime } from "@/utils/format-date";
import { Can } from "@/components/auth/can";
import { Pager } from "@/components/admin/pager";
import { ReasonDialog } from "@/components/admin/reason-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { Ban, Check, Loader2, RefreshCw, X, XCircle } from "lucide-react";

const STATUS_TABS: { value: CancellationStatus; label: string }[] = [
  { value: "OPEN", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "WITHDRAWN", label: "Withdrawn" },
];

/**
 * Shipment cancellation queue.
 *
 * Customers cancel unpaid shipments themselves; a paid shipment becomes a
 * request here. Approving cancels the shipment (and a booked courier pickup)
 * and, when it was paid, opens a refund request in Refunds. Rejecting emails
 * the customer the reason.
 */
export default function CancellationsPage() {
  const [status, setStatus] = useState<CancellationStatus>("OPEN");
  const [page, setPage] = useState(1);
  const limit = 20;

  const { data, error, isLoading, isFetching, refetch } =
    useCancellationRequests({
      status,
      page,
      limit,
    });
  const requests = data?.data ?? [];
  const loadError = error
    ? hasStatus(error, 404)
      ? "The connected server does not have cancellation requests yet. Deploy the latest server build, then reload this page."
      : getApiErrorMessage(error, "Could not load cancellation requests.")
    : null;

  const [approveTarget, setApproveTarget] =
    useState<CancellationRequest | null>(null);
  const [rejectTarget, setRejectTarget] = useState<CancellationRequest | null>(
    null,
  );
  const { mutate: approve, isPending: isApproving } = useApproveCancellation();
  const { mutate: reject, isPending: isRejecting } = useRejectCancellation();

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[13px] font-medium text-muted-foreground">
            Operations
          </span>
          <h1 className="flex items-center gap-2.5 text-[26px] leading-8 font-bold tracking-[-0.02em] text-admin-ink">
            <XCircle className="size-6 text-primary" />
            Cancellation requests
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Approving a paid shipment opens a refund. Rejecting emails your
            reason and the shipment goes ahead.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="inline-flex flex-wrap gap-1 rounded-xl bg-muted p-1"
            role="tablist"
            aria-label="Filter by status"
          >
            {STATUS_TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={status === t.value}
                onClick={() => {
                  setStatus(t.value);
                  setPage(1);
                }}
                className={cn(
                  "inline-flex h-[34px] items-center rounded-[9px] px-3 text-[13px] font-semibold transition-colors",
                  status === t.value
                    ? "bg-card text-primary shadow-xs"
                    : "text-admin-strong hover:text-admin-ink",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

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

      {/* Requests table */}
      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Shipment</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Customer&apos;s reason</TableHead>
              <TableHead>Requested</TableHead>
              <TableHead>
                {status === "OPEN" ? "If approved" : "Decision"}
              </TableHead>
              <TableHead className="w-[200px] text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-56 text-center">
                  <Loader2 className="mx-auto size-7 animate-spin text-primary" />
                </TableCell>
              </TableRow>
            ) : loadError ? (
              <TableRow>
                <TableCell colSpan={6} className="h-56 text-center">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <Ban className="size-10 text-danger opacity-45" />
                    <p className="mx-auto max-w-md font-medium">{loadError}</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : requests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-56 text-center">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <Ban className="size-10 opacity-25" />
                    <p className="font-medium">No requests here.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              requests.map((request) => {
                const shipment = request.shipment;
                const isPaid = shipment.paymentStatus === "PAID";

                return (
                  <TableRow key={request.id}>
                    <TableCell>
                      <span className="font-mono text-[13px] font-bold text-admin-ink">
                        {shipment.customTrackingNumber}
                      </span>
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        <StatusBadge status={shipment.shipmentStatus} small />
                        <StatusBadge
                          status={shipment.paymentStatus}
                          kind="payment"
                          variant="soft"
                          small
                        />
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm font-semibold text-admin-ink">
                        {shipment.user?.name ?? "—"}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {shipment.user?.email}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-[300px] whitespace-normal text-sm text-admin-strong">
                      {request.reason ? (
                        <>“{request.reason}”</>
                      ) : (
                        <span className="italic text-muted-foreground">
                          No reason given
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-[13px] text-muted-foreground">
                      {formatDateTime(request.createdAt)}
                    </TableCell>
                    <TableCell className="max-w-[240px] whitespace-normal text-sm">
                      {request.status === "OPEN" ? (
                        isPaid ? (
                          <Badge variant="violet">
                            Refund{" "}
                            {shipment.actualPrice != null
                              ? formatCurrency(
                                  shipment.currency ?? "PLN",
                                  shipment.actualPrice,
                                )
                              : ""}{" "}
                            opens
                          </Badge>
                        ) : (
                          <Badge variant="neutral">
                            Cancelled, nothing to refund
                          </Badge>
                        )
                      ) : (
                        <>
                          <StatusBadge
                            status={request.status}
                            kind="flow"
                            small
                          />
                          {request.decisionNotes && (
                            <span className="mt-1 block text-xs text-muted-foreground">
                              {request.decisionNotes}
                            </span>
                          )}
                          {request.refundRequestId && (
                            <Link
                              href="/dashboard/refunds"
                              className="mt-1 block text-xs font-semibold text-primary hover:underline"
                            >
                              Refund opened
                            </Link>
                          )}
                        </>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {request.status === "OPEN" ? (
                        <div className="flex justify-end gap-2">
                          <Can do="shipment:write" fallback="disable">
                            <Button
                              size="sm"
                              onClick={() => setApproveTarget(request)}
                            >
                              <Check className="size-3.5" />
                              Approve
                            </Button>
                          </Can>
                          <Can do="shipment:write" fallback="disable">
                            <Button
                              size="sm"
                              variant="destructive-outline"
                              onClick={() => setRejectTarget(request)}
                            >
                              <X className="size-3.5" />
                              Reject
                            </Button>
                          </Can>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {request.decidedAt
                            ? formatDateTime(request.decidedAt)
                            : "—"}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>

        <Pager
          page={page}
          pagination={data?.pagination}
          onPageChange={setPage}
          isLoading={isFetching}
        />
      </Card>

      <ReasonDialog
        open={!!approveTarget}
        onOpenChange={(open) => !open && setApproveTarget(null)}
        title={`Cancel ${approveTarget?.shipment.customTrackingNumber ?? "shipment"}?`}
        description={
          <div className="space-y-2">
            <p>
              The shipment is cancelled and a booked courier pickup is cancelled
              with the carrier. If the carrier refuses, nothing changes.
            </p>
            {approveTarget?.shipment.paymentStatus === "PAID" && (
              <p>
                It was paid, so a refund request opens in Refunds. Approve it
                there to send the money back.
              </p>
            )}
            <p className="font-semibold text-admin-ink">
              Void the shipping label in the carrier&apos;s portal yourself.
            </p>
          </div>
        }
        label="Note to keep with the decision"
        confirmLabel="Approve cancellation"
        visibility="internal"
        isLoading={isApproving}
        onConfirm={(notes) => {
          if (!approveTarget) return;
          approve(
            { id: approveTarget.id, notes: notes || undefined },
            { onSuccess: () => setApproveTarget(null) },
          );
        }}
      />

      <ReasonDialog
        open={!!rejectTarget}
        onOpenChange={(open) => !open && setRejectTarget(null)}
        title={`Reject cancellation · ${rejectTarget?.shipment.customTrackingNumber ?? ""}`}
        description="The shipment goes ahead. The customer is emailed the reason below."
        label="Reason for the customer"
        placeholder="Explain why the shipment goes ahead"
        required
        destructive
        visibility="customer-email"
        visibilityNote="Customer gets an email: “Your cancellation request was declined. The shipment goes ahead.” followed by your reason."
        confirmLabel="Reject and email"
        isLoading={isRejecting}
        onConfirm={(reason) => {
          if (!rejectTarget) return;
          reject(
            { id: rejectTarget.id, reason },
            { onSuccess: () => setRejectTarget(null) },
          );
        }}
      />
    </div>
  );
}
