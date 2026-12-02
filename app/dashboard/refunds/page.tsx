"use client";

import { useState } from "react";
import {
  useApproveRefund,
  useCompleteRefund,
  useRefundRequests,
  useRejectRefund,
} from "@/hooks/admin/use-refunds";
import type { RefundRequest, RefundStatus } from "@/types/refund";
import { formatCurrency } from "@/utils/format-currency";
import { formatDateTime } from "@/utils/format-date";
import { Can } from "@/components/auth/can";
import { Pager } from "@/components/admin/pager";
import { ReasonDialog } from "@/components/admin/reason-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/ui/status-badge";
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
  Banknote,
  Check,
  Clock,
  Eye,
  Loader2,
  ReceiptText,
  RefreshCw,
  RotateCcw,
  X,
} from "lucide-react";

const STATUS_TABS: { value: RefundStatus | "ALL"; label: string }[] = [
  { value: "PENDING", label: "Waiting" },
  { value: "APPROVED", label: "Approved" },
  { value: "COMPLETED", label: "Completed" },
  { value: "REJECTED", label: "Rejected" },
  { value: "ALL", label: "All" },
];

const GATEWAY_LABEL = { STRIPE: "Stripe", PAYU: "PayU" } as const;

/** What a request is waiting on, in words staff can act on. */
function describeState(
  request: RefundRequest,
): { text: string; tone: "muted" | "warn" | "danger" } | null {
  if (request.status === "PENDING" && request.gatewayStatus === "FAILED") {
    return {
      text: `Gateway refused last attempt: ${request.gatewayError ?? "no reason given"}`,
      tone: "danger",
    };
  }
  if (request.status === "APPROVED" && request.paymentGateway) {
    return {
      text: `Sent to ${GATEWAY_LABEL[request.paymentGateway]}; completes when it confirms.`,
      tone: "muted",
    };
  }
  if (request.status === "APPROVED") {
    return {
      text: "Manual refund: send the money, then mark it paid out.",
      tone: "warn",
    };
  }
  if (request.status === "REJECTED" && request.rejectionReason) {
    return { text: request.rejectionReason, tone: "muted" };
  }
  return null;
}

/**
 * Refund requests.
 *
 * Requests open when staff approve a paid shipment's cancellation or ask for
 * a refund on an invoice. Approving refunds the invoice in full through the
 * gateway the customer paid with; "refund by hand" only records the approval
 * so staff can pay back some other way and mark it paid out afterwards.
 */
export default function RefundsPage() {
  const [status, setStatus] = useState<RefundStatus | "ALL">("PENDING");
  const [page, setPage] = useState(1);
  const limit = 20;

  const { data, isLoading, isFetching, refetch } = useRefundRequests({
    status: status === "ALL" ? undefined : status,
    page,
    limit,
  });
  const requests = data?.data ?? [];

  const [approveTarget, setApproveTarget] = useState<RefundRequest | null>(null);
  const [manual, setManual] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<RefundRequest | null>(null);
  const [completeTarget, setCompleteTarget] = useState<RefundRequest | null>(null);
  const [externalRef, setExternalRef] = useState("");

  const { mutate: approve, isPending: isApproving } = useApproveRefund();
  const { mutate: reject, isPending: isRejecting } = useRejectRefund();
  const { mutate: complete, isPending: isCompleting } = useCompleteRefund();

  const amountOf = (request: RefundRequest) =>
    request.invoice
      ? formatCurrency(
          request.invoice.currency ?? "PLN",
          request.invoice.totalAmount,
        )
      : "—";

  const renderStatusPill = (request: RefundRequest) => {
    if (request.status === "PENDING" && request.gatewayStatus === "FAILED") {
      return <StatusBadge kind="flow" status="FAILED" label="Failed" />;
    }
    if (request.status === "APPROVED" && !request.paymentGateway) {
      return <Badge variant="violet">Manual payout</Badge>;
    }
    if (request.status === "COMPLETED") {
      return <StatusBadge kind="flow" status="REFUNDED" label="Refunded" />;
    }
    if (request.status === "REJECTED") {
      return <StatusBadge kind="flow" status="REJECTED" label="Declined" />;
    }
    return <StatusBadge kind="flow" status={request.status} />;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[13px] font-medium text-muted-foreground">
            Finance
          </span>
          <h1 className="mt-0.5 flex items-center gap-2.5 text-[26px] leading-8 font-bold tracking-tight text-admin-ink">
            <RotateCcw className="size-6 text-primary" />
            Refunds
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Refund through the original gateway, retry a failed one, or pay out by hand and record the transfer.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Tabs
            value={status}
            onValueChange={(value) => {
              setStatus(value as RefundStatus | "ALL");
              setPage(1);
            }}
          >
            <TabsList>
              {STATUS_TABS.map((t) => (
                <TabsTrigger key={t.value} value={t.value}>
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={isFetching ? "size-3.5 animate-spin" : "size-3.5"} />
            Refresh
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice</TableHead>
              <TableHead numeric>Amount</TableHead>
              <TableHead>Gateway</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Requested</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="h-56 text-center">
                  <Loader2 className="mx-auto size-7 animate-spin text-primary" />
                </TableCell>
              </TableRow>
            ) : requests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-56 text-center">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <ReceiptText className="size-9 opacity-25" />
                    <p className="text-sm font-semibold text-admin-ink">
                      No refund requests here.
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              requests.map((request) => {
                const state = describeState(request);
                return (
                  <TableRow key={request.id}>
                    <TableCell className="font-mono text-[13px] font-bold text-admin-ink">
                      {request.invoice?.invoiceNumber ?? "—"}
                    </TableCell>
                    <TableCell numeric className="font-bold text-admin-ink">
                      {amountOf(request)}
                    </TableCell>
                    <TableCell className="text-admin-strong">
                      {request.paymentGateway
                        ? GATEWAY_LABEL[request.paymentGateway]
                        : "Manual / bank"}
                    </TableCell>
                    <TableCell className="max-w-[260px] whitespace-normal text-sm">
                      <span>
                        {request.reason || (
                          <span className="italic text-muted-foreground">
                            No reason given
                          </span>
                        )}
                      </span>
                      {state && (
                        <span
                          className={
                            state.tone === "danger"
                              ? "mt-1 flex items-start gap-1 text-xs text-danger-fg"
                              : state.tone === "warn"
                                ? "mt-1 flex items-start gap-1 text-xs text-warning-fg"
                                : "mt-1 flex items-start gap-1 text-xs text-muted-foreground"
                          }
                        >
                          {state.tone === "danger" ? (
                            <AlertTriangle className="mt-0.5 size-3 shrink-0" />
                          ) : state.tone === "muted" &&
                            request.status === "APPROVED" ? (
                            <Clock className="mt-0.5 size-3 shrink-0" />
                          ) : null}
                          {state.text}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      <span>{formatDateTime(request.requestedAt)}</span>
                      {request.requestedByAdmin && (
                        <span className="block text-xs">
                          by {request.requestedByAdmin.name}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>{renderStatusPill(request)}</TableCell>
                    <TableCell className="text-right">
                      {request.status === "PENDING" && (
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <Can do="shipment:write" fallback="disable">
                            <Button
                              size="sm"
                              onClick={() => {
                                setManual(false);
                                setApproveTarget(request);
                              }}
                            >
                              <Check className="size-3.5" />
                              {request.gatewayStatus === "FAILED"
                                ? "Retry"
                                : "Approve"}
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
                      )}
                      {request.status === "APPROVED" && !request.paymentGateway && (
                        <Can do="shipment:write" fallback="disable">
                          <Button
                            size="sm"
                            onClick={() => {
                              setExternalRef("");
                              setCompleteTarget(request);
                            }}
                          >
                            <Check className="size-3.5" />
                            Mark paid out
                          </Button>
                        </Can>
                      )}
                      {(request.status === "COMPLETED" ||
                        request.status === "REJECTED") && (
                        <span className="text-xs text-muted-foreground">
                          {request.completedAt
                            ? formatDateTime(request.completedAt)
                            : request.approvedAt
                              ? formatDateTime(request.approvedAt)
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
        title={`Refund ${approveTarget ? amountOf(approveTarget) : ""}?`}
        description={
          manual
            ? "Nothing is sent. Pay the customer back yourself, then come back and mark it paid out."
            : "The full invoice amount goes back to the customer through the gateway they paid with. If the gateway refuses, the request comes back here with its reason."
        }
        label="Note"
        visibility="internal"
        confirmLabel={manual ? "Approve, I'll refund by hand" : "Send refund"}
        isLoading={isApproving}
        onConfirm={(notes) => {
          if (!approveTarget) return;
          approve(
            {
              id: approveTarget.id,
              payload: { notes: notes || undefined, manual },
            },
            { onSettled: () => setApproveTarget(null) },
          );
        }}
      >
        <div className="flex items-start justify-between gap-4 rounded-xl border border-border bg-background p-3">
          <div className="space-y-0.5">
            <Label htmlFor="manual-refund" className="font-semibold text-admin-ink">
              Refund by hand instead
            </Label>
            <p className="text-xs text-muted-foreground">
              For a bank transfer, or when the payment can&apos;t be refunded
              through the gateway.
            </p>
          </div>
          <Switch
            id="manual-refund"
            checked={manual}
            onCheckedChange={setManual}
          />
        </div>
      </ReasonDialog>

      <ReasonDialog
        open={!!rejectTarget}
        onOpenChange={(open) => !open && setRejectTarget(null)}
        title="Reject this refund?"
        description="No money is sent. The reason is kept on the request."
        label="Reason"
        required
        destructive
        visibility="customer-email"
        visibilityNote="Emailed on decline. Explain clearly why the refund was declined."
        confirmLabel="Reject refund"
        isLoading={isRejecting}
        onConfirm={(reason) => {
          if (!rejectTarget) return;
          reject(
            { id: rejectTarget.id, reason },
            { onSuccess: () => setRejectTarget(null) },
          );
        }}
      />

      <Dialog
        open={!!completeTarget}
        onOpenChange={(open) => !open && setCompleteTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <div className="mb-1 inline-flex size-11 items-center justify-center rounded-[14px] bg-success-bg text-success-fg">
              <Banknote className="size-5" />
            </div>
            <DialogTitle>
              Mark paid out by hand
              {completeTarget ? ` · ${amountOf(completeTarget)}` : ""}
            </DialogTitle>
            <DialogDescription>
              Only once the money has left. This closes the refund; nothing is
              sent through the gateway.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!completeTarget) return;
              complete(
                {
                  id: completeTarget.id,
                  externalRefundId: externalRef.trim() || undefined,
                },
                { onSuccess: () => setCompleteTarget(null) },
              );
            }}
          >
            <div className="space-y-2">
              <Label
                htmlFor="external-ref"
                className="text-[13px] font-semibold text-admin-strong"
              >
                Transfer reference{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </Label>
              <Input
                id="external-ref"
                value={externalRef}
                onChange={(e) => setExternalRef(e.target.value)}
                placeholder="Bank transfer reference"
              />
            </div>

            <div className="mls-note mls-note-cust">
              <Eye aria-hidden="true" />
              <span>
                The invoice and shipment are marked refunded and the customer is
                notified.
              </span>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCompleteTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isCompleting}>
                {isCompleting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Check className="size-4" />
                )}
                Mark paid out
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
