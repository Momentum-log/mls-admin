"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useEmailPreview } from "@/hooks/admin/use-email-templates";
import type {
  EmailPreviewResponse,
  EmailPreviewSampleRecipient,
} from "@/types/email-template";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertTriangle,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Loader2,
  Paperclip,
  User,
} from "lucide-react";

export interface EmailAttachmentSummary {
  id?: string;
  name: string;
  size: number;
  mimeType: string;
}

export interface PreviewRecipientOption extends EmailPreviewSampleRecipient {
  id: string;
  label: string;
}

export function formatAttachmentSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AttachmentFileIcon({
  mimeType,
  name,
  className = "h-3.5 w-3.5 shrink-0",
}: {
  mimeType: string;
  name: string;
  className?: string;
}) {
  const lower = name.toLowerCase();
  if (mimeType.startsWith("image/") || /\.(png|jpe?g|webp|gif)$/.test(lower)) {
    return <ImageIcon className={className} />;
  }
  if (/\.(csv|xlsx?)$/.test(lower)) {
    return <FileSpreadsheet className={className} />;
  }
  return <FileText className={className} />;
}

const DEFAULT_OPTION: PreviewRecipientOption = {
  id: "__sample__",
  label: "Sample recipient (Anna Kowalska)",
  email: "anna.kowalska@example.com",
  name: "Anna Kowalska",
  userCode: "MLS-1042",
  companyName: "Kowalska Sp. z o.o.",
};

/**
 * Server-rendered message preview inside the MLS header, sign-off and footer.
 * Sandboxed without scripts; same-origin only so its height can be read to fit the frame.
 */
export function EmailPreview({
  subject,
  bodyHtml,
  preheader,
  attachments = [],
  sampleRecipients = [],
  onUnknownVariablesChange,
}: {
  subject: string;
  bodyHtml: string;
  preheader?: string;
  attachments?: EmailAttachmentSummary[];
  sampleRecipients?: PreviewRecipientOption[];
  onUnknownVariablesChange?: (unknown: string[]) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(DEFAULT_OPTION.id);
  const [previewData, setPreviewData] = useState<EmailPreviewResponse | null>(null);
  const [isError, setIsError] = useState(false);
  const requestIdRef = useRef(0);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(560);

  const options = useMemo(
    () => [DEFAULT_OPTION, ...sampleRecipients.slice(0, 15)],
    [sampleRecipients],
  );

  const activeRecipient =
    options.find((o) => o.id === selectedId) ?? DEFAULT_OPTION;

  const { mutate: renderPreview, isPending: isFetching } = useEmailPreview();

  useEffect(() => {
    const timer = setTimeout(() => {
      const reqId = ++requestIdRef.current;
      renderPreview(
        {
          subject: subject || "(no subject)",
          bodyHtml,
          preheader: preheader || undefined,
          sampleRecipient: {
            email: activeRecipient.email,
            name: activeRecipient.name,
            userCode: activeRecipient.userCode,
            companyName: activeRecipient.companyName,
          },
        },
        {
          onSuccess: (res) => {
            if (reqId !== requestIdRef.current) return;
            setPreviewData(res);
            setIsError(false);
          },
          onError: () => {
            if (reqId !== requestIdRef.current) return;
            setIsError(true);
          },
        },
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [
    subject,
    bodyHtml,
    preheader,
    activeRecipient.email,
    activeRecipient.name,
    activeRecipient.userCode,
    activeRecipient.companyName,
    renderPreview,
  ]);

  const unknownVariables = useMemo(
    () => previewData?.unknownVariables ?? [],
    [previewData?.unknownVariables],
  );

  useEffect(() => {
    onUnknownVariablesChange?.(unknownVariables);
  }, [unknownVariables, onUnknownVariablesChange]);

  const data = previewData;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <User className="h-3.5 w-3.5 shrink-0 text-admin-muted" />
          <span className="shrink-0 text-xs text-muted-foreground">
            Preview as
          </span>
          <Select value={activeRecipient.id} onValueChange={setSelectedId}>
            <SelectTrigger className="h-8 max-w-[240px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options.map((opt) => (
                <SelectItem key={opt.id} value={opt.id} className="text-xs">
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {isFetching && (
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" />
            Rendering…
          </span>
        )}
      </div>

      {unknownVariables.length > 0 && (
        <div className="mls-note mls-note-danger">
          <AlertTriangle className="h-4 w-4" />
          <span>
            Unknown variable{unknownVariables.length === 1 ? "" : "s"}:{" "}
            <code className="font-mono font-semibold">
              {unknownVariables.join(", ")}
            </code>
            . Remove or replace before sending.
          </span>
        </div>
      )}

      {isError ? (
        <div className="flex h-64 items-center justify-center rounded-xl border border-admin-line-soft bg-card p-6 text-center text-xs text-muted-foreground">
          Could not render server preview. Check that mls-server is running.
        </div>
      ) : (
        <iframe
          ref={frameRef}
          title="Email preview"
          sandbox="allow-same-origin"
          className="w-full rounded-xl border border-admin-line-soft bg-muted"
          style={{ height }}
          onLoad={() => {
            const doc = frameRef.current?.contentDocument;
            if (doc) {
              setHeight(Math.max(420, doc.documentElement.scrollHeight));
            }
          }}
          srcDoc={data?.html ?? ""}
        />
      )}

      {attachments.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-3">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-admin-strong">
            <Paperclip className="h-3.5 w-3.5 text-brand-blue" />
            <span>
              {attachments.length} attachment
              {attachments.length === 1 ? "" : "s"}
            </span>
          </div>
          <ul className="flex flex-wrap gap-1.5">
            {attachments.map((file, index) => (
              <li
                key={file.id ?? `${file.name}-${index}`}
                className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-admin-line-soft bg-background px-2.5 py-1 text-xs text-admin-ink"
              >
                <AttachmentFileIcon
                  mimeType={file.mimeType}
                  name={file.name}
                  className="h-3.5 w-3.5 shrink-0 text-brand-blue"
                />
                <span className="max-w-[180px] truncate font-medium">
                  {file.name}
                </span>
                <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                  {formatAttachmentSize(file.size)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
