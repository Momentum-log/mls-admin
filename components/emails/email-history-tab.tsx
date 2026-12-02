"use client";

import { useState } from "react";
import Link from "next/link";
import {
  useCancelEmailCampaign,
  useEmailCampaignDetail,
  useEmailCampaigns,
  useResumeEmailCampaign,
} from "@/hooks/admin/use-email-templates";
import type {
  EmailCampaign,
  EmailCampaignRecipientStatus,
  EmailCampaignStatus,
} from "@/types/email-template";
import { Can } from "@/components/auth/can";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime } from "@/utils/format-date";
import {
  Activity,
  AlertTriangle,
  Eye,
  History,
  Loader2,
  Mail,
  Play,
  Square,
} from "lucide-react";

export interface SessionSentEmail {
  id: string;
  sentAt: string;
  subject: string;
  recipient: string;
  senderName: string;
  isTest?: boolean;
}

function campaignStatusVariant(
  status: EmailCampaignStatus,
): "info" | "warning" | "success" | "danger" | "neutral" {
  switch (status) {
    case "COMPLETED":
      return "success";
    case "SENDING":
      return "info";
    case "QUEUED":
      return "warning";
    case "FAILED":
      return "danger";
    case "CANCELLED":
      return "neutral";
  }
}

function recipientStatusVariant(
  status: EmailCampaignRecipientStatus,
): "success" | "danger" | "warning" {
  if (status === "SENT") return "success";
  if (status === "FAILED") return "danger";
  return "warning";
}

function CampaignDetailDialog({
  campaignId,
  onClose,
}: {
  campaignId: string | null;
  onClose: () => void;
}) {
  const [statusFilter, setStatusFilter] = useState<
    EmailCampaignRecipientStatus | "ALL"
  >("ALL");
  const { data, isLoading } = useEmailCampaignDetail(campaignId, {
    limit: 100,
    status: statusFilter === "ALL" ? undefined : statusFilter,
  });
  const { mutate: cancelCampaign, isPending: isCancelling } =
    useCancelEmailCampaign();
  const { mutate: resumeCampaign, isPending: isResuming } =
    useResumeEmailCampaign();

  const campaign = data?.campaign;
  const counts = campaign?.counts;
  const progressPct =
    counts && counts.total > 0
      ? Math.round(((counts.sent + counts.failed) / counts.total) * 100)
      : 0;

  return (
    <Dialog open={!!campaignId} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[760px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>{campaign?.subject ?? "Campaign details"}</span>
            {campaign && (
              <Badge variant={campaignStatusVariant(campaign.status)}>
                {campaign.status}
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription>
            {campaign
              ? `Created ${formatDateTime(campaign.createdAt)} by ${campaign.createdByName || "Admin"}`
              : "Loading campaign status…"}
          </DialogDescription>
        </DialogHeader>

        {isLoading || !campaign ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-brand-blue" />
          </div>
        ) : (
          <div className="space-y-4">
            {campaign.stoppedReason && (
              <div className="mls-note mls-note-danger">
                <AlertTriangle className="h-4 w-4" />
                <span>{campaign.stoppedReason}</span>
              </div>
            )}

            <div className="space-y-2 rounded-xl border border-admin-line-soft bg-background p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap gap-3 tabular-nums">
                  <span className="font-semibold text-admin-ink">
                    Total: {campaign.counts.total}
                  </span>
                  <span className="font-semibold text-success-fg">
                    Sent: {campaign.counts.sent}
                  </span>
                  <span className="font-semibold text-danger-fg">
                    Failed: {campaign.counts.failed}
                  </span>
                  <span className="text-muted-foreground">
                    Pending: {campaign.counts.pending}
                  </span>
                </div>
                <span className="font-bold tabular-nums text-admin-ink">
                  {progressPct}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-brand-blue transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(["ALL", "SENT", "FAILED", "PENDING"] as const).map((s) => (
                  <Button
                    key={s}
                    type="button"
                    size="sm"
                    variant={statusFilter === s ? "default" : "outline"}
                    onClick={() => setStatusFilter(s)}
                  >
                    {s === "ALL" ? "All" : s}
                  </Button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                {(campaign.status === "QUEUED" ||
                  campaign.status === "SENDING") && (
                  <Can do="email:write" fallback="disable">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isCancelling}
                      onClick={() => cancelCampaign(campaign.id)}
                    >
                      {isCancelling ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Square className="h-3.5 w-3.5" />
                      )}
                      Cancel campaign
                    </Button>
                  </Can>
                )}
                {(campaign.status === "CANCELLED" ||
                  campaign.status === "FAILED") && (
                  <Can do="email:write" fallback="disable">
                    <Button
                      type="button"
                      size="sm"
                      disabled={isResuming}
                      onClick={() => resumeCampaign(campaign.id)}
                    >
                      {isResuming ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Play className="h-3.5 w-3.5" />
                      )}
                      Resume campaign
                    </Button>
                  </Can>
                )}
              </div>
            </div>

            <div className="max-h-72 overflow-y-auto rounded-xl border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Recipient</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(data?.recipients ?? []).length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={3}
                        className="h-24 text-center text-xs text-muted-foreground"
                      >
                        No recipients match this filter.
                      </TableCell>
                    </TableRow>
                  ) : (
                    (data?.recipients ?? []).map((r) => (
                      <TableRow key={r.id}>
                        <TableCell>
                          <div className="text-xs font-medium text-admin-ink">
                            {r.name || "—"}
                          </div>
                          <div className="font-mono text-[11px] text-muted-foreground">
                            {r.email}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={recipientStatusVariant(r.status)}>
                            {r.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-[260px] text-xs text-muted-foreground">
                          {r.error ? (
                            <span className="text-danger-fg">{r.error}</span>
                          ) : r.sentAt ? (
                            formatDateTime(r.sentAt)
                          ) : (
                            "Queued"
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function EmailHistoryTab({
  sessionSends,
  initialSelectedCampaignId = null,
}: {
  sessionSends: SessionSentEmail[];
  initialSelectedCampaignId?: string | null;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedCampaignId,
  );
  const { data, isLoading } = useEmailCampaigns({ page: 1, limit: 25 });
  const { mutate: cancelCampaign } = useCancelEmailCampaign();
  const { mutate: resumeCampaign } = useResumeEmailCampaign();

  const campaigns: EmailCampaign[] = data?.data ?? [];

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>
            <History className="h-[18px] w-[18px] text-brand-blue" />
            Bulk campaigns
          </CardTitle>
          <CardAction>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/activity-logs">
                <Activity className="h-3.5 w-3.5" />
                Also in Activity log
              </Link>
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Created</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Status</TableHead>
                <TableHead numeric>Progress</TableHead>
                <TableHead>Sender</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-44 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-brand-blue" />
                  </TableCell>
                </TableRow>
              ) : campaigns.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-44 text-center">
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <Mail className="h-9 w-9 opacity-25" />
                      <p className="text-sm font-semibold text-admin-strong">
                        No bulk email campaigns yet
                      </p>
                      <p className="max-w-sm text-xs text-muted-foreground">
                        Create a multi-recipient campaign from the Send tab to
                        track live delivery progress and per-recipient results
                        here.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                campaigns.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(c.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold text-admin-ink">
                        {c.subject}
                      </div>
                      {c.stoppedReason && (
                        <div className="mt-0.5 max-w-xs truncate text-[11px] text-danger-fg">
                          {c.stoppedReason}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={campaignStatusVariant(c.status)}>
                        {c.status}
                      </Badge>
                    </TableCell>
                    <TableCell numeric className="text-xs tabular-nums">
                      <span className="font-semibold text-success-fg">
                        {c.counts.sent}
                      </span>
                      <span className="text-muted-foreground">
                        {" "}
                        / {c.counts.total}
                      </span>
                      {c.counts.failed > 0 && (
                        <span className="ml-1.5 font-semibold text-danger-fg">
                          ({c.counts.failed} failed)
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-admin-subtle">
                      {c.createdByName || "Admin"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedId(c.id)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </Button>
                        {(c.status === "QUEUED" || c.status === "SENDING") && (
                          <Can do="email:write" fallback="disable">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => cancelCampaign(c.id)}
                            >
                              <Square className="h-3.5 w-3.5" />
                              Cancel
                            </Button>
                          </Can>
                        )}
                        {(c.status === "CANCELLED" ||
                          c.status === "FAILED") && (
                          <Can do="email:write" fallback="disable">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => resumeCampaign(c.id)}
                            >
                              <Play className="h-3.5 w-3.5" />
                              Resume
                            </Button>
                          </Can>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {sessionSends.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>
              <Mail className="h-[18px] w-[18px] text-brand-blue" />
              Single sends (this session)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sent</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Recipient</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead>Sender</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessionSends.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(entry.sentAt)}
                    </TableCell>
                    <TableCell className="font-semibold text-admin-ink">
                      {entry.subject}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {entry.recipient}
                    </TableCell>
                    <TableCell>
                      <Badge variant={entry.isTest ? "info" : "success"}>
                        {entry.isTest ? "Test sent" : "Sent"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-admin-subtle">
                      {entry.senderName}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <CampaignDetailDialog
        campaignId={selectedId}
        onClose={() => setSelectedId(null)}
      />
    </div>
  );
}
