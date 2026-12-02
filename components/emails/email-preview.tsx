"use client";

import { useDeferredValue, useRef, useState } from "react";
import { renderMessagePreview } from "@/lib/email/message-layout";
import { FileSpreadsheet, FileText, Image as ImageIcon, Paperclip } from "lucide-react";

export interface EmailAttachmentSummary {
  id?: string;
  name: string;
  size: number;
  mimeType: string;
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

/**
 * The message as the recipient will see it, inside the MLS header, sign-off
 * and footer. Sandboxed without scripts, so nothing in it runs and no link
 * opens; same-origin only so its height can be read to fit the frame.
 */
export function EmailPreview({
  subject,
  bodyHtml,
  preheader,
  attachments = [],
}: {
  subject: string;
  bodyHtml: string;
  preheader?: string;
  attachments?: EmailAttachmentSummary[];
}) {
  // Typing stays responsive; the preview catches up a moment later.
  const deferredBody = useDeferredValue(bodyHtml);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(560);

  return (
    <div className="space-y-2.5">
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
        srcDoc={renderMessagePreview({
          subject: subject || "(no subject)",
          bodyHtml: deferredBody,
          preheader,
        })}
      />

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
