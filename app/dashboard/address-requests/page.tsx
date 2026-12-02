"use client";

import { useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import {
  CheckCircle2,
  Clock3,
  Eye,
  FileText,
  Loader2,
  MapPin,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { getApiErrorMessage } from "@/lib/api-error";
import { getAddressRequestProofFile } from "@/lib/api/admin/address-requests";
import {
  useAddressRequestDetails,
  useAddressRequests,
  useApproveAddressRequest,
  useRejectAddressRequest,
} from "@/hooks/admin/use-address-requests";
import {
  AddressPayload,
  AddressRequest,
  AddressRequestStatus,
  AddressRequestTimelineEvent,
} from "@/types/address-request";
import { formatDateTime, formatRelativeTime } from "@/utils/format-date";
import { Pager } from "@/components/admin/pager";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const DEFAULT_LIMIT = 20;

type StatusFilter = "ALL" | AddressRequestStatus;
type DecisionMode = "approve" | "reject";

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

function formatAddress(address?: AddressPayload | null): string {
  if (!address) return "Not available";

  const parts = [
    address.street,
    address.city,
    address.state,
    address.postalCode,
    address.country,
  ]
    .map((part) => (typeof part === "string" ? part.trim() : ""))
    .filter(Boolean);

  return parts.length ? parts.join(", ") : "Not available";
}

function getNote(request?: AddressRequest): string {
  if (!request) return "";
  return (
    (request.feedback as string) ||
    (request.adminNote as string) ||
    (request.reviewNotes as string) ||
    (request.note as string) ||
    (request.rejectionReason as string) ||
    ""
  );
}

function buildTimeline(request?: AddressRequest): AddressRequestTimelineEvent[] {
  if (!request) return [];

  if (Array.isArray(request.timeline) && request.timeline.length > 0) {
    return request.timeline;
  }

  const fallbackTimeline: AddressRequestTimelineEvent[] = [
    {
      type: "SUBMITTED",
      timestamp: request.createdAt,
      note: "Address verification request submitted by user.",
    },
  ];

  if (request.status !== "PENDING") {
    fallbackTimeline.push({
      type: request.status,
      timestamp:
        (request.reviewedAt as string) ||
        (request.updatedAt as string) ||
        request.createdAt,
      note: getNote(request) || undefined,
    });
  }

  return fallbackTimeline;
}

function TimelineItem({ event }: { event: AddressRequestTimelineEvent }) {
  const action =
    (event.type as string) ||
    (event.action as string) ||
    (event.status as string) ||
    "UPDATE";
  const when = (event.timestamp as string) || (event.createdAt as string);
  const actorName =
    (event.performedBy?.name as string) ||
    (event.actor?.name as string) ||
    "System";
  const note =
    (event.note as string) ||
    (event.feedback as string) ||
    (event.details as string) ||
    "";

  return (
    <li className="relative pb-4 pl-6 last:pb-0">
      <span className="absolute top-2 left-0 size-2.5 rounded-full bg-primary" />
      <div className="rounded-xl border border-border bg-muted/30 p-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-bold text-admin-ink">{action}</p>
          <p className="text-xs text-muted-foreground">
            {when ? formatDateTime(when) : "Unknown time"}
          </p>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">By {actorName}</p>
        {note && <p className="mt-2 text-sm text-admin-strong">{note}</p>}
      </div>
    </li>
  );
}

export default function AddressRequestsPage() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_LIMIT);
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(
    null,
  );
  const [decisionMode, setDecisionMode] = useState<DecisionMode | null>(null);
  const [decisionNotes, setDecisionNotes] = useState("");
  const [proofLoadingId, setProofLoadingId] = useState<string | null>(null);

  const { data, isLoading, isFetching, refetch } = useAddressRequests({
    page,
    limit,
    status: status === "ALL" ? undefined : status,
  });

  const {
    data: selectedRequest,
    isLoading: isDetailsLoading,
    refetch: refetchDetails,
  } = useAddressRequestDetails(
    selectedRequestId ?? undefined,
    !!selectedRequestId,
  );

  const { mutate: approveRequest, isPending: isApproving } =
    useApproveAddressRequest();
  const { mutate: rejectRequest, isPending: isRejecting } =
    useRejectAddressRequest();

  const requests = useMemo(
    () => data?.requests ?? data?.data ?? [],
    [data?.requests, data?.data],
  );

  const pagination =
    data?.pagination ??
    ({
      total: requests.length,
      page,
      limit,
      totalPages: 1,
    } as const);

  const requestTimeline = buildTimeline(selectedRequest);
  const isDecisionPending = isApproving || isRejecting;
  const isSelectedPending = selectedRequest?.status === "PENDING";

  const closeDecisionDialog = () => {
    setDecisionMode(null);
    setDecisionNotes("");
  };

  const handleOpenProof = async (requestId: string) => {
    try {
      setProofLoadingId(requestId);
      const blob = await getAddressRequestProofFile(requestId);
      const objectUrl = URL.createObjectURL(blob);
      const newTab = window.open(objectUrl, "_blank", "noopener,noreferrer");

      if (!newTab) {
        toast.error("Unable to open a new tab. Please enable popups.");
      }

      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Proof file is unavailable or has already been removed.",
        ),
      );
    } finally {
      setProofLoadingId(null);
    }
  };

  const submitDecision = () => {
    if (!selectedRequestId || !decisionMode) return;

    const cleanedNotes = decisionNotes.trim();

    if (decisionMode === "reject" && !cleanedNotes) {
      toast.error("Reject notes are required.");
      return;
    }

    if (decisionMode === "approve") {
      approveRequest(
        {
          requestId: selectedRequestId,
          payload: {
            notes: cleanedNotes || undefined,
          },
        },
        {
          onSuccess: () => {
            closeDecisionDialog();
            refetch();
            refetchDetails();
          },
        },
      );
      return;
    }

    rejectRequest(
      {
        requestId: selectedRequestId,
        payload: {
          feedback: cleanedNotes,
          notes: cleanedNotes,
        },
      },
      {
        onSuccess: () => {
          closeDecisionDialog();
          refetch();
          refetchDetails();
        },
      },
    );
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[13px] font-medium text-muted-foreground">
            Operations
          </span>
          <h1 className="flex items-center gap-2.5 text-[26px] leading-8 font-bold tracking-[-0.02em] text-admin-ink">
            <MapPin className="size-6 text-primary" />
            Address requests
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review, approve, and reject user address verification submissions.
            Rejections email your reason.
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
            disabled={isFetching}
            onClick={() => {
              refetch();
              if (selectedRequestId) {
                refetchDetails();
              }
            }}
          >
            <RefreshCw
              className={cn("size-4", isFetching && "animate-spin")}
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* Table Card */}
      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Request</TableHead>
              <TableHead>User</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Submitted</TableHead>
              <TableHead>Last update</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-44 text-center">
                  <Loader2 className="mx-auto size-6 animate-spin text-primary" />
                </TableCell>
              </TableRow>
            ) : requests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-44 text-center">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <FileText className="size-8 opacity-30" />
                    <p>No address requests found.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              requests.map((request) => (
                <TableRow
                  key={request.id}
                  data-state={
                    selectedRequestId === request.id ? "selected" : undefined
                  }
                  className="cursor-pointer"
                  onClick={() => setSelectedRequestId(request.id)}
                >
                  <TableCell>
                    <p className="font-mono text-[13px] font-bold text-primary">
                      {request.id}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatAddress(request.newAddress)}
                    </p>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm font-semibold text-admin-ink">
                      {request.user?.name || "Unknown User"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {request.user?.email || "No email"}
                    </p>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={request.status} kind="flow" small />
                  </TableCell>
                  <TableCell className="text-[13px] text-muted-foreground">
                    {formatRelativeTime(request.createdAt)}
                  </TableCell>
                  <TableCell className="text-[13px] text-muted-foreground">
                    {request.reviewedAt
                      ? formatDateTime(request.reviewedAt)
                      : "Not reviewed"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedRequestId(request.id);
                      }}
                    >
                      Review
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <Pager
          page={page}
          pagination={pagination}
          onPageChange={setPage}
          isLoading={isLoading}
          pageSize={limit}
          onPageSizeChange={(next) => {
            setLimit(next);
            setPage(1);
          }}
          pageSizeOptions={[10, 20, 30, 50]}
        />
      </Card>

      {/* Details Sheet */}
      <Sheet
        open={!!selectedRequestId}
        onOpenChange={(open) => !open && setSelectedRequestId(null)}
      >
        <SheetContent side="right">
          <SheetHeader>
            <div className="space-y-1.5 pr-8">
              <span className="mls-eyebrow">Address request</span>
              <SheetTitle className="font-mono text-lg font-bold text-admin-ink">
                {selectedRequest?.id ?? "Loading…"}
              </SheetTitle>
              <SheetDescription>
                Review address data, proof file, and decision timeline.
              </SheetDescription>
            </div>
          </SheetHeader>

          {isDetailsLoading || !selectedRequest ? (
            <div className="flex h-[50vh] items-center justify-center">
              <Loader2 className="size-6 animate-spin text-primary" />
            </div>
          ) : (
            <SheetBody>
              <Card>
                <CardHeader>
                  <CardTitle>Request snapshot</CardTitle>
                  <StatusBadge
                    status={selectedRequest.status}
                    kind="flow"
                    small
                  />
                </CardHeader>
                <CardContent>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-sm">
                    <dt className="text-muted-foreground">User</dt>
                    <dd className="font-semibold text-admin-ink">
                      {selectedRequest.user?.name || "Unknown User"}
                      <span className="block text-xs font-normal text-muted-foreground">
                        {selectedRequest.user?.email || "No email"}
                      </span>
                    </dd>
                    <dt className="text-muted-foreground">Current</dt>
                    <dd className="font-medium text-admin-strong">
                      {formatAddress(selectedRequest.activeAddress)}
                    </dd>
                    <dt className="text-muted-foreground">Requested</dt>
                    <dd className="font-semibold text-admin-ink">
                      {formatAddress(selectedRequest.newAddress)}
                    </dd>
                    <dt className="text-muted-foreground">Submitted</dt>
                    <dd className="font-medium text-admin-strong">
                      {formatDateTime(selectedRequest.createdAt)}
                    </dd>
                    <dt className="text-muted-foreground">Reviewed</dt>
                    <dd className="font-medium text-admin-strong">
                      {selectedRequest.reviewedAt
                        ? formatDateTime(selectedRequest.reviewedAt)
                        : "Not reviewed"}
                    </dd>
                  </dl>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>
                    <FileText className="size-4 text-primary" />
                    Proof file
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Open the submitted proof file in a new tab for full review.
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => handleOpenProof(selectedRequest.id)}
                    disabled={proofLoadingId === selectedRequest.id}
                  >
                    {proofLoadingId === selectedRequest.id ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                    View proof in new tab
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Timeline</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul>
                    {requestTimeline.map((event, index) => (
                      <TimelineItem
                        key={`${event.type || event.action}-${index}`}
                        event={event}
                      />
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Decision</CardTitle>
                </CardHeader>
                <CardContent>
                  {isSelectedPending ? (
                    <div className="flex flex-wrap gap-2">
                      <Button onClick={() => setDecisionMode("approve")}>
                        <CheckCircle2 className="size-4" />
                        Approve
                      </Button>
                      <Button
                        variant="destructive-outline"
                        onClick={() => setDecisionMode("reject")}
                      >
                        <XCircle className="size-4" />
                        Reject
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock3 className="size-4" />
                      This request is already processed.
                    </div>
                  )}
                </CardContent>
              </Card>
            </SheetBody>
          )}
        </SheetContent>
      </Sheet>

      {/* Decision Dialog */}
      <Dialog
        open={!!decisionMode}
        onOpenChange={(open) => !open && closeDecisionDialog()}
      >
        <DialogContent className="sm:max-w-[540px]">
          <DialogHeader className="gap-3">
            <div
              className={cn(
                "inline-flex size-11 items-center justify-center rounded-[14px]",
                decisionMode === "reject"
                  ? "bg-danger-tint text-danger-fg"
                  : "bg-success-bg text-success-fg",
              )}
            >
              {decisionMode === "reject" ? (
                <XCircle className="size-5" />
              ) : (
                <CheckCircle2 className="size-5" />
              )}
            </div>
            <div className="space-y-1">
              <DialogTitle className="text-[19px] leading-[26px] font-bold text-admin-ink">
                {decisionMode === "approve"
                  ? "Approve address request"
                  : "Reject address request"}
              </DialogTitle>
              <DialogDescription>
                {decisionMode === "approve"
                  ? "Add optional internal notes before approving this request."
                  : "Explain why this request is declined. Your reason is emailed to the customer."}
              </DialogDescription>
            </div>
          </DialogHeader>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[13px] font-semibold text-admin-strong">
                Notes{" "}
                <span
                  className={
                    decisionMode === "reject"
                      ? "text-danger"
                      : "font-normal text-muted-foreground"
                  }
                >
                  {decisionMode === "reject" ? "(required)" : "(optional)"}
                </span>
              </p>
              {decisionMode === "reject" && (
                <Badge variant="warning">Emailed to customer</Badge>
              )}
            </div>
            <Textarea
              value={decisionNotes}
              onChange={(event) => setDecisionNotes(event.target.value)}
              placeholder={
                decisionMode === "reject"
                  ? "Reason for rejection"
                  : "Optional approval note"
              }
              rows={4}
            />
          </div>

          {decisionMode === "reject" && (
            <div className="mls-note mls-note-cust">
              <Eye />
              <span>
                <strong>Customer sees:</strong> your rejection reason in their
                email notification.
              </span>
            </div>
          )}

          <DialogFooter>
            <Button variant="ghost" onClick={closeDecisionDialog}>
              Cancel
            </Button>
            <Button
              variant={decisionMode === "reject" ? "destructive" : "default"}
              onClick={submitDecision}
              disabled={
                isDecisionPending ||
                (decisionMode === "reject" && !decisionNotes.trim())
              }
            >
              {isDecisionPending && <Loader2 className="size-4 animate-spin" />}
              {decisionMode === "approve" ? "Approve" : "Reject and email"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
