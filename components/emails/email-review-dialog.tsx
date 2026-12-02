"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import type { AudienceSummary } from "@/components/emails/audience-builder";
import {
  AttachmentFileIcon,
  formatAttachmentSize,
  type EmailAttachmentSummary,
} from "@/components/emails/email-preview";
import type { ResolveAudienceResponse } from "@/types/email-template";
import { AlertTriangle, Loader2, Send, X } from "lucide-react";

export function EmailReviewDialog({
  open,
  onOpenChange,
  subject,
  fromName,
  summary,
  resolved,
  isResolving = false,
  attachments = [],
  isSending,
  onRemoveRecipient,
  onConfirmSend,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subject: string;
  fromName: string;
  summary: AudienceSummary;
  resolved?: ResolveAudienceResponse | null;
  isResolving?: boolean;
  attachments?: EmailAttachmentSummary[];
  isSending: boolean;
  onRemoveRecipient: (email: string) => void;
  onConfirmSend: () => void;
}) {
  const [checked, setChecked] = useState(false);

  const handleOpenChange = (next: boolean) => {
    if (!next) setChecked(false);
    onOpenChange(next);
  };

  const totalAttachmentBytes = attachments.reduce((sum, a) => sum + a.size, 0);

  const exactTotal = resolved ? resolved.total : summary.totalKnown;
  const duplicateCount = resolved ? resolved.duplicateCount : summary.duplicateCount;
  const excludedCount = resolved ? resolved.excludedCount : summary.excludedCount;
  const invalidCount = resolved ? resolved.invalidCount : summary.malformedCount;
  const exceedsCap = resolved?.exceedsCap ?? false;

  const previewRows = resolved
    ? resolved.recipients.map((r) => ({
        email: r.email,
        name: r.name || r.email,
        sources: r.sources,
        flag: r.flag,
      }))
    : summary.rows;

  const countLabel = isResolving
    ? "resolving…"
    : `${exactTotal.toLocaleString()} recipient${exactTotal === 1 ? "" : "s"}`;

  const sendBlocked =
    !checked || isSending || isResolving || exactTotal === 0 || exceedsCap;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <div className="mb-1 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-blue text-primary-foreground">
            <Send className="h-5 w-5" />
          </div>
          <DialogTitle>Review and send to {countLabel}?</DialogTitle>
          <DialogDescription>
            “{subject || "(no subject)"}” from{" "}
            <strong className="font-semibold text-admin-ink">{fromName}</strong>
            . Sending cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {isResolving && (
            <div className="flex items-center gap-2 rounded-xl border border-admin-line-soft bg-background p-3 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-brand-blue" />
              Resolving exact recipients, exclusions, and duplicates…
            </div>
          )}

          {exceedsCap && resolved && (
            <div className="mls-note mls-note-danger">
              <AlertTriangle className="h-4 w-4" />
              <span>
                This audience has{" "}
                <strong>{resolved.total.toLocaleString()}</strong> recipients,
                which exceeds the cap of{" "}
                <strong>{resolved.cap.toLocaleString()}</strong> per campaign.
                Narrow the segments or list to continue.
              </span>
            </div>
          )}

          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl border border-admin-line-soft bg-background p-3.5 text-xs">
            <dt className="text-muted-foreground">Resolved recipients</dt>
            <dd className="text-right font-bold tabular-nums text-admin-ink">
              {isResolving ? "…" : exactTotal.toLocaleString()}
            </dd>
            <dt className="text-muted-foreground">Segments selected</dt>
            <dd className="text-right font-bold tabular-nums text-admin-ink">
              {summary.selectedSegments.length}
            </dd>
            {attachments.length > 0 && (
              <>
                <dt className="text-muted-foreground">Attachments</dt>
                <dd className="text-right font-semibold tabular-nums text-admin-ink">
                  {attachments.length} ({formatAttachmentSize(totalAttachmentBytes)})
                </dd>
              </>
            )}
            {duplicateCount > 0 && (
              <>
                <dt className="text-muted-foreground">Duplicates merged</dt>
                <dd className="text-right font-semibold tabular-nums text-warning-fg">
                  −{duplicateCount}
                </dd>
              </>
            )}
            {excludedCount > 0 && (
              <>
                <dt className="text-muted-foreground">Excluded by rules</dt>
                <dd className="text-right font-semibold tabular-nums text-admin-strong">
                  −{excludedCount}
                </dd>
              </>
            )}
            {invalidCount > 0 && (
              <>
                <dt className="text-muted-foreground">Malformed skipped</dt>
                <dd className="text-right font-semibold tabular-nums text-danger-fg">
                  {invalidCount}
                </dd>
              </>
            )}
          </dl>

          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {attachments.map((file, index) => (
                <Badge
                  key={file.id ?? `${file.name}-${index}`}
                  variant="neutral"
                  className="h-7 gap-1.5 px-2.5 text-xs"
                >
                  <AttachmentFileIcon
                    mimeType={file.mimeType}
                    name={file.name}
                    className="h-3 w-3 shrink-0"
                  />
                  <span className="max-w-[180px] truncate">{file.name}</span>
                  <span className="text-[11px] text-muted-foreground">
                    {formatAttachmentSize(file.size)}
                  </span>
                </Badge>
              ))}
            </div>
          )}

          {summary.selectedSegments.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {summary.selectedSegments.map((seg) => (
                <Badge key={seg.id} variant="info">
                  {seg.label}
                </Badge>
              ))}
            </div>
          )}

          {previewRows.length > 0 && (
            <div className="max-h-56 overflow-y-auto rounded-xl border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Recipient</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Source</TableHead>
                    {!summary.hasSegments && <TableHead className="w-10" />}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {previewRows.slice(0, 20).map((row) => (
                    <TableRow key={row.email}>
                      <TableCell className="text-xs font-medium text-admin-ink">
                        {row.name}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {row.email}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {row.sources.map((src) => (
                            <Badge key={src} variant="neutral">
                              {src}
                            </Badge>
                          ))}
                          {row.flag && (
                            <Badge
                              variant={
                                row.flag === "Banned"
                                  ? "danger"
                                  : row.flag === "Unverified"
                                    ? "warning"
                                    : "neutral"
                              }
                            >
                              {row.flag}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      {!summary.hasSegments && (
                        <TableCell>
                          <button
                            type="button"
                            aria-label={`Remove ${row.email}`}
                            onClick={() => onRemoveRecipient(row.email)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-admin-muted transition-colors hover:bg-muted hover:text-admin-ink"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {previewRows.length > 20 && (
                <p className="border-t border-admin-line-soft bg-background px-3 py-2 text-xs text-muted-foreground">
                  Showing 20 of {previewRows.length.toLocaleString()} recipients.
                </p>
              )}
            </div>
          )}

          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-admin-ink">
            <input
              type="checkbox"
              className="h-4 w-4 rounded accent-brand-blue"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
            />
            I’ve checked the recipient list and preview
          </label>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => handleOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={sendBlocked}
            onClick={onConfirmSend}
          >
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {summary.isBulk ? `Queue send (${countLabel})` : "Send now"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
