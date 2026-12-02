"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "react-hot-toast";
import {
  useAccountUpgradeRequests,
  useAccountChangeSettings,
  useApproveAccountUpgrade,
  useRejectAccountUpgrade,
  useUpdateAccountChangeSettings,
} from "@/hooks/admin/use-account-upgrades";
import { getAccountUpgradeProofFile } from "@/lib/api/admin/account-upgrades";
import { getApiErrorMessage } from "@/lib/api-error";
import type {
  AccountUpgradeRequest,
  AccountUpgradeStatus,
} from "@/types/account-upgrade";
import { formatDateTime } from "@/utils/format-date";
import { Can } from "@/components/auth/can";
import { Pager } from "@/components/admin/pager";
import { ReasonDialog } from "@/components/admin/reason-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import CopyButton from "@/components/ui/copy-button";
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
import {
  AlertTriangle,
  ArrowLeftRight,
  Building2,
  Check,
  FileSearch,
  Loader2,
  User,
  X,
} from "lucide-react";

const STATUS_TABS: { value: AccountUpgradeStatus; label: string }[] = [
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
];

function isDowngrade(request: AccountUpgradeRequest | null): boolean {
  return request?.direction === "DOWNGRADE";
}

/**
 * Customers asking to become business accounts or return to individual.
 * Check the NIP against the public registry (or the attached document),
 * then approve or reject.
 */
export default function BusinessUpgradesPage() {
  const [status, setStatus] = useState<AccountUpgradeStatus>("PENDING");
  const [page, setPage] = useState(1);
  const limit = 20;
  const { data, isLoading, isFetching } = useAccountUpgradeRequests({
    status,
    page,
    limit,
  });
  const requests = data?.data ?? [];

  const [approveTarget, setApproveTarget] =
    useState<AccountUpgradeRequest | null>(null);
  const [rejectTarget, setRejectTarget] =
    useState<AccountUpgradeRequest | null>(null);
  const [openingProof, setOpeningProof] = useState<string | null>(null);
  const { mutate: approve, isPending: isApproving } =
    useApproveAccountUpgrade();
  const { mutate: reject, isPending: isRejecting } = useRejectAccountUpgrade();
  const { data: allowDowngrade, isLoading: isLoadingSetting } =
    useAccountChangeSettings();
  const { mutate: saveSetting, isPending: isSavingSetting } =
    useUpdateAccountChangeSettings();

  const openProof = async (id: string) => {
    setOpeningProof(id);
    try {
      const blob = await getAccountUpgradeProofFile(id);
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not open the document"));
    } finally {
      setOpeningProof(null);
    }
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
            <ArrowLeftRight className="size-6 text-primary" />
            Account changes
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Business upgrades and returns to individual. The account type
            decides which customs form the customer files.
          </p>
        </div>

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
      </div>

      {/* Policy toggle card */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
          <div className="space-y-0.5">
            <p className="text-[15px] font-bold text-admin-ink">
              Allow business accounts to return to individual
            </p>
            <p className="text-xs text-muted-foreground">
              Off by default. When off, business customers cannot request it.
              Individual customers can always ask for a business account.
            </p>
          </div>
          <Can do="staff:write" fallback="disable">
            <Switch
              checked={allowDowngrade ?? false}
              disabled={isLoadingSetting || isSavingSetting}
              onCheckedChange={(checked) => saveSetting(checked)}
              aria-label="Allow business accounts to return to individual"
            />
          </Can>
        </CardContent>
      </Card>

      {/* Requests table */}
      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Change</TableHead>
              <TableHead>Company / reason</TableHead>
              <TableHead>NIP / Tax number</TableHead>
              <TableHead>Requested</TableHead>
              <TableHead className="w-[260px] text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-56 text-center">
                  <Loader2 className="mx-auto size-7 animate-spin text-primary" />
                </TableCell>
              </TableRow>
            ) : requests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-56 text-center">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <Building2 className="size-10 opacity-25" />
                    <p className="font-medium">No requests here.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              requests.map((request) => {
                const downgrade = isDowngrade(request);
                return (
                  <TableRow key={request.id}>
                    <TableCell>
                      {request.user ? (
                        <Link
                          href={`/dashboard/users/${request.user.userCode}`}
                          className="text-sm font-semibold text-primary hover:text-brand-blue-hover hover:underline"
                        >
                          {request.user.name}
                        </Link>
                      ) : (
                        "—"
                      )}
                      <span className="block text-xs text-muted-foreground">
                        {request.user?.email}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={downgrade ? "neutral" : "info"}
                        className="gap-1"
                      >
                        {downgrade ? (
                          <User className="size-3" />
                        ) : (
                          <Building2 className="size-3" />
                        )}
                        {downgrade ? "Back to individual" : "To business"}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs whitespace-normal text-sm font-medium text-admin-ink">
                      {downgrade ? (
                        <span className="font-normal text-admin-strong">
                          {request.reason ?? "No reason given"}
                        </span>
                      ) : (
                        request.companyName
                      )}
                    </TableCell>
                    <TableCell>
                      {downgrade || !request.nip ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono text-[13px] font-semibold text-admin-ink">
                          {request.nip}
                          <CopyButton
                            text={request.nip}
                            tooltipText="Copy NIP"
                          />
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-[13px] text-muted-foreground">
                      {formatDateTime(request.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-wrap justify-end gap-2">
                        {request.proofFile && (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={openingProof === request.id}
                            onClick={() => openProof(request.id)}
                          >
                            <FileSearch className="size-3.5" />
                            Document
                          </Button>
                        )}
                        {request.status === "PENDING" ? (
                          <>
                            <Can do="user:write" fallback="disable">
                              <Button
                                size="sm"
                                onClick={() => setApproveTarget(request)}
                              >
                                <Check className="size-3.5" />
                                Approve
                              </Button>
                            </Can>
                            <Can do="user:write" fallback="disable">
                              <Button
                                size="sm"
                                variant="destructive-outline"
                                onClick={() => setRejectTarget(request)}
                              >
                                <X className="size-3.5" />
                                Reject
                              </Button>
                            </Can>
                          </>
                        ) : (
                          <StatusBadge
                            status={request.status}
                            kind="flow"
                            small
                            title={request.adminFeedback ?? undefined}
                          />
                        )}
                      </div>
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

      {/* Warning note */}
      <div className="mls-note mls-note-warn">
        <AlertTriangle />
        <span>
          <strong>Approving a return to individual</strong> clears the company
          name and NIP from future invoices and switches the customer to the
          individual customs form. Past invoices do not change. Rejecting emails
          your reason.
        </span>
      </div>

      <ConfirmDialog
        open={!!approveTarget}
        onOpenChange={(open) => !open && setApproveTarget(null)}
        title={
          isDowngrade(approveTarget)
            ? "Return this account to individual?"
            : "Approve this business account?"
        }
        description={
          isDowngrade(approveTarget)
            ? `${approveTarget?.user?.name ?? "The customer"} becomes an individual account. Company name and NIP are cleared and the billing profile becomes personal. Past orders keep their tax. The customer is emailed.`
            : `${approveTarget?.user?.name ?? "The customer"} becomes a business account for ${approveTarget?.companyName ?? ""} (NIP ${approveTarget?.nip ?? ""}). Check the NIP in the public registry first. The customer is emailed.`
        }
        confirmLabel="Approve"
        isLoading={isApproving}
        onConfirm={() => {
          if (!approveTarget) return;
          approve(approveTarget.id, {
            onSettled: () => setApproveTarget(null),
          });
        }}
      />

      <ReasonDialog
        open={!!rejectTarget}
        onOpenChange={(open) => !open && setRejectTarget(null)}
        title="Reject this request?"
        description="The account stays as it is. The customer is emailed what you write below."
        label="What the customer should know"
        placeholder="e.g. The NIP does not match the company name in the registry."
        required
        maxLength={2000}
        destructive
        visibility="customer-email"
        confirmLabel="Reject and email"
        isLoading={isRejecting}
        onConfirm={(feedback) => {
          if (!rejectTarget) return;
          if (feedback.length < 5) {
            toast.error("Write at least 5 characters for the customer.");
            return;
          }
          reject(
            { id: rejectTarget.id, feedback },
            { onSuccess: () => setRejectTarget(null) },
          );
        }}
      />
    </div>
  );
}
