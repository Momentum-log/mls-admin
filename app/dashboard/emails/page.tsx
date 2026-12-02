"use client";

import { useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "react-hot-toast";
import { z } from "zod";
import {
  useCreateEmailCampaign,
  useEmailTemplates,
  useResolveEmailAudience,
  useSendOneOffEmail,
  useUpsertEmailTemplate,
} from "@/hooks/admin/use-email-templates";
import { fileToBase64Attachment } from "@/lib/api/admin/email-templates";
import { useMe } from "@/hooks/auth/use-auth";
import type {
  EmailTemplate,
  EmailTemplateType,
  ResolveAudienceResponse,
} from "@/types/email-template";
import { formatDateTime } from "@/utils/format-date";
import { EXAMPLE_MESSAGES } from "@/lib/email/example-messages";
import { toEmailHtml } from "@/lib/email/to-email-html";
import {
  AudienceBuilder,
  summarizeAudience,
  type AudienceState,
} from "@/components/emails/audience-builder";
import {
  EmailHistoryTab,
  type SessionSentEmail,
} from "@/components/emails/email-history-tab";
import {
  AttachmentFileIcon,
  EmailPreview,
  formatAttachmentSize,
  type EmailAttachmentSummary,
  type PreviewRecipientOption,
} from "@/components/emails/email-preview";
import { EmailReviewDialog } from "@/components/emails/email-review-dialog";
import { RichTextEditor } from "@/components/emails/rich-text-editor";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Check,
  Eye,
  FileText,
  History,
  Info,
  Loader2,
  Mail,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Send,
  Upload,
  Users,
  X,
} from "lucide-react";

const DEFAULT_SENDER_NAME = "Momentum Logistics Services";
const ATTACHMENT_ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,.csv,.xlsx,.docx";
const ALLOWED_ATTACHMENT_EXT_RE = /\.(pdf|png|jpe?g|webp|csv|xlsx|docx)$/i;
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MB per file
const MAX_TOTAL_ATTACHMENT_BYTES = 15 * 1024 * 1024; // 15 MB total (under Brevo 20 MB cap)

interface EmailAttachmentItem extends EmailAttachmentSummary {
  id: string;
  file: File;
}

const TYPES: EmailTemplateType[] = ["SERVICE", "MARKETING", "AUTHENTICATION"];

const templateSchema = z.object({
  name: z
    .string()
    .trim()
    .regex(
      /^[a-z0-9][a-z0-9-_]*$/,
      "Use lowercase letters, numbers, - or _ for the name.",
    ),
  subject: z.string().trim().min(1, "Add a subject."),
  body: z.string().trim().min(1, "Add the email body."),
  type: z.enum(["AUTHENTICATION", "SERVICE", "MARKETING"]),
});

const sendSchema = z.object({
  to: z.string().trim().email("Enter a valid email address."),
  subject: z.string().trim().min(1, "Add a subject."),
  preheader: z.string().trim().max(200).optional(),
  html: z.string().trim().min(1, "Write the message."),
  fromName: z.string().trim().optional(),
});

function templateTypeBadgeVariant(
  type: EmailTemplateType,
): "violet" | "info" | "neutral" {
  if (type === "MARKETING") return "violet";
  if (type === "SERVICE") return "info";
  return "neutral";
}

function formatTemplateType(type: EmailTemplateType): string {
  return type.charAt(0) + type.slice(1).toLowerCase();
}

function TemplateDialog({
  open,
  template,
  onOpenChange,
}: {
  open: boolean;
  template: EmailTemplate | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[680px]">
        <DialogHeader>
          <div className="mb-1 flex h-11 w-11 items-center justify-center rounded-xl bg-info-bg text-info-fg">
            <FileText className="h-5 w-5" />
          </div>
          <DialogTitle>
            {template ? `Edit ${template.name}` : "New template"}
          </DialogTitle>
          <DialogDescription>
            The body is Handlebars: {"{{name}}"} inserts a value the server
            passes in.
          </DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so each opening starts from the chosen template. */}
        <TemplateForm template={template} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function TemplateForm({
  template,
  onDone,
}: {
  template: EmailTemplate | null;
  onDone: () => void;
}) {
  const [form, setForm] = useState(
    template
      ? {
          name: template.name,
          subject: template.subject,
          body: template.body,
          type: template.type,
        }
      : {
          name: "",
          subject: "",
          body: "",
          type: "SERVICE" as EmailTemplateType,
        },
  );
  const [error, setError] = useState<string | null>(null);
  const { mutate: save, isPending } = useUpsertEmailTemplate();

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const parsed = templateSchema.safeParse(form);
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Check the form.");
          return;
        }
        save(parsed.data, { onSuccess: onDone });
      }}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="tpl-name">Name</Label>
          <Input
            id="tpl-name"
            className="font-mono"
            placeholder="holiday-schedule"
            value={form.name}
            disabled={!!template}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <p className="text-xs text-muted-foreground">
            Lowercase letters, numbers, - and _
          </p>
        </div>
        <div className="space-y-1.5">
          <Label>Type</Label>
          <Select
            value={form.type}
            onValueChange={(value) =>
              setForm({ ...form, type: value as EmailTemplateType })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {formatTemplateType(t)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tpl-subject">Subject</Label>
        <Input
          id="tpl-subject"
          value={form.subject}
          onChange={(e) => setForm({ ...form, subject: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tpl-body">HTML body (Handlebars)</Label>
        <Textarea
          id="tpl-body"
          className="min-h-56 font-mono text-xs"
          value={form.body}
          onChange={(e) => setForm({ ...form, body: e.target.value })}
        />
      </div>
      {error && (
        <div className="mls-note mls-note-danger">
          <Info className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Check className="h-4 w-4" />
          )}
          Save template
        </Button>
      </DialogFooter>
    </form>
  );
}

/**
 * Email composer supporting both single-recipient sends and bulk campaigns
 * with per-recipient merge variables, inline images, and file attachments.
 */
function EmailComposer({
  initialTo = "",
  initialSubject,
  initialBodyHtml,
  templates,
  onSentSingle,
  onCampaignCreated,
}: {
  initialTo?: string;
  initialSubject?: string;
  initialBodyHtml?: string;
  templates: EmailTemplate[];
  onSentSingle: (entry: SessionSentEmail) => void;
  onCampaignCreated: (campaignId: string) => void;
}) {
  const { data: me } = useMe();
  const [sourceId, setSourceId] = useState(
    initialBodyHtml ? "custom-template" : EXAMPLE_MESSAGES[0].id,
  );
  // Bumped when a preset or template is loaded, so TipTap remounts cleanly.
  const [editorKey, setEditorKey] = useState(0);
  const [editorSeedHtml, setEditorSeedHtml] = useState(
    initialBodyHtml ?? EXAMPLE_MESSAGES[0].bodyHtml,
  );

  const [audience, setAudience] = useState<AudienceState>({
    directEmail: initialTo,
    pickedUsers: [],
    selectedSegments: [],
    pastedRaw: "",
    exclusions: { banned: true, unverified: false, optedOut: false },
  });

  const [form, setForm] = useState({
    subject: initialSubject || EXAMPLE_MESSAGES[0].subject,
    preheader: initialBodyHtml ? "" : EXAMPLE_MESSAGES[0].preheader,
    // Sent on purpose: left empty, the server falls back to its configured
    // sender name.
    fromName: DEFAULT_SENDER_NAME,
  });

  const [body, setBody] = useState({
    html: initialBodyHtml ?? EXAMPLE_MESSAGES[0].bodyHtml,
    isEmpty: false,
  });

  const [attachments, setAttachments] = useState<EmailAttachmentItem[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const attachmentSeqRef = useRef(0);

  const [error, setError] = useState<string | null>(null);
  const [unknownVariables, setUnknownVariables] = useState<string[]>([]);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [resolvedAudience, setResolvedAudience] =
    useState<ResolveAudienceResponse | null>(null);
  const [encodingFiles, setEncodingFiles] = useState(false);

  const { mutate: send, isPending: isSendingOne } = useSendOneOffEmail();
  const { mutate: createCampaign, isPending: isCreatingCampaign } =
    useCreateEmailCampaign();
  const { mutate: resolveAudience, isPending: isResolving } =
    useResolveEmailAudience();

  const isPending = isSendingOne || isCreatingCampaign || encodingFiles;

  const emailHtml = useMemo(() => toEmailHtml(body.html), [body.html]);
  const summary = useMemo(() => summarizeAudience(audience), [audience]);
  const totalAttachmentBytes = useMemo(
    () => attachments.reduce((sum, item) => sum + item.size, 0),
    [attachments],
  );

  const sampleRecipients = useMemo<PreviewRecipientOption[]>(() => {
    const out: PreviewRecipientOption[] = [];
    for (const u of audience.pickedUsers) {
      out.push({
        id: `user:${u.id}`,
        label: `${u.name || u.email} (${u.email})`,
        email: u.email,
        name: u.name,
        userCode: u.userCode,
      });
    }
    if (audience.directEmail.trim()) {
      const email = audience.directEmail.trim();
      out.push({
        id: `direct:${email}`,
        label: email,
        email,
        name: null,
      });
    }
    return out;
  }, [audience.pickedUsers, audience.directEmail]);

  const handleAttachFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    setAttachmentError(null);
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (selected.length === 0) return;

    let runningTotal = totalAttachmentBytes;
    const added: EmailAttachmentItem[] = [];
    const rejected: string[] = [];

    for (const file of selected) {
      if (!ALLOWED_ATTACHMENT_EXT_RE.test(file.name)) {
        rejected.push(`${file.name} has an unsupported file type`);
        continue;
      }
      if (file.size > MAX_ATTACHMENT_BYTES) {
        rejected.push(`${file.name} exceeds 10 MB`);
        continue;
      }
      if (runningTotal + file.size > MAX_TOTAL_ATTACHMENT_BYTES) {
        rejected.push(`${file.name} exceeds the 15 MB total limit`);
        continue;
      }
      runningTotal += file.size;
      attachmentSeqRef.current += 1;
      added.push({
        id: `att-${attachmentSeqRef.current}`,
        file,
        name: file.name,
        size: file.size,
        mimeType: file.type || "application/octet-stream",
      });
    }

    if (added.length > 0) {
      setAttachments((prev) => [...prev, ...added]);
    }
    if (rejected.length > 0) {
      const msg = rejected.join("; ");
      setAttachmentError(msg);
      toast.error(msg);
    }
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachmentError(null);
    setAttachments((prev) => prev.filter((item) => item.id !== id));
  };

  const loadSource = (id: string) => {
    setSourceId(id);
    if (id.startsWith("tpl:")) {
      const tplId = id.slice(4);
      const tpl = templates.find((t) => t.id === tplId);
      if (!tpl) return;
      setForm((f) => ({ ...f, subject: tpl.subject }));
      setEditorSeedHtml(tpl.body);
      setBody({ html: tpl.body, isEmpty: !tpl.body.trim() });
      setEditorKey((k) => k + 1);
      return;
    }
    const next = EXAMPLE_MESSAGES.find((m) => m.id === id);
    if (!next) return;
    setForm((f) => ({ ...f, subject: next.subject, preheader: next.preheader }));
    setEditorSeedHtml(next.bodyHtml);
    setBody({ html: next.bodyHtml, isEmpty: false });
    setEditorKey((k) => k + 1);
  };

  const handleRemoveRecipient = (email: string) => {
    const lower = email.toLowerCase();
    setAudience((prev) => ({
      ...prev,
      directEmail:
        prev.directEmail.trim().toLowerCase() === lower ? "" : prev.directEmail,
      pickedUsers: prev.pickedUsers.filter(
        (u) => u.email.toLowerCase() !== lower,
      ),
      pastedRaw: prev.pastedRaw
        .split(/[\n,;]+/)
        .map((t) => t.trim())
        .filter((t) => t && t.toLowerCase() !== lower)
        .join("\n"),
    }));
    setResolvedAudience((prev) => {
      if (!prev) return prev;
      const recipients = prev.recipients.filter(
        (r) => r.email.toLowerCase() !== lower,
      );
      return {
        ...prev,
        recipients,
        total: recipients.length,
        exceedsCap: recipients.length > prev.cap,
      };
    });
  };

  const buildAudiencePayload = () => ({
    directEmail: audience.directEmail.trim() || undefined,
    userIds: audience.pickedUsers.map((u) => u.id),
    segments: audience.selectedSegments,
    pastedRaw: audience.pastedRaw.trim() || undefined,
    exclusions: audience.exclusions,
  });

  const handleOpenReview = () => {
    setError(null);
    if (!form.subject.trim()) {
      setError("Add a subject before reviewing.");
      return;
    }
    if (body.isEmpty || !emailHtml.trim()) {
      setError("Write the message before reviewing.");
      return;
    }
    if (unknownVariables.length > 0) {
      setError(
        `Remove or fix unknown variables before sending: ${unknownVariables.join(", ")}`,
      );
      return;
    }
    if (summary.totalKnown === 0 && !summary.hasSegments) {
      setError("Add at least one recipient or select a segment.");
      return;
    }
    setResolvedAudience(null);
    setReviewOpen(true);
    if (summary.isBulk) {
      resolveAudience(buildAudiencePayload(), {
        onSuccess: (data) => setResolvedAudience(data),
      });
    }
  };

  const encodeCurrentAttachments = async () => {
    if (attachments.length === 0) return undefined;
    setEncodingFiles(true);
    try {
      return await Promise.all(
        attachments.map((item) => fileToBase64Attachment(item.file)),
      );
    } finally {
      setEncodingFiles(false);
    }
  };

  const handleConfirmSend = async () => {
    let encodedAttachments;
    try {
      encodedAttachments = await encodeCurrentAttachments();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not read attachment files.",
      );
      return;
    }

    if (summary.isBulk) {
      createCampaign(
        {
          ...buildAudiencePayload(),
          subject: form.subject.trim(),
          bodyHtml: emailHtml,
          preheader: form.preheader.trim() || undefined,
          fromName: form.fromName.trim() || undefined,
          attachments: encodedAttachments,
        },
        {
          onSuccess: (campaign) => {
            setReviewOpen(false);
            setResolvedAudience(null);
            setAudience((prev) => ({
              ...prev,
              directEmail: "",
              pickedUsers: [],
              selectedSegments: [],
              pastedRaw: "",
            }));
            setAttachments([]);
            onCampaignCreated(campaign.id);
          },
        },
      );
      return;
    }

    const recipient = summary.singleRecipientEmail ?? "";
    const parsed = sendSchema.safeParse({
      to: recipient,
      subject: form.subject,
      preheader: form.preheader,
      html: body.isEmpty ? "" : emailHtml,
      fromName: form.fromName,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the form.");
      setReviewOpen(false);
      return;
    }

    const { fromName, preheader, ...rest } = parsed.data;
    send(
      {
        ...rest,
        fromName: fromName || undefined,
        preheader: preheader || undefined,
        attachments: encodedAttachments,
      },
      {
        onSuccess: () => {
          onSentSingle({
            id: `${Date.now()}`,
            sentAt: new Date().toISOString(),
            subject: rest.subject,
            recipient: rest.to,
            senderName: fromName || DEFAULT_SENDER_NAME,
          });
          setReviewOpen(false);
          // Keep the message so it can go to the next person too.
          setAudience((prev) => ({
            ...prev,
            directEmail: "",
            pickedUsers: [],
            pastedRaw: "",
          }));
        },
      },
    );
  };

  const handleSendTestToMe = async () => {
    setError(null);
    if (!me?.email) {
      toast.error("No signed-in admin email found for test send.");
      return;
    }
    const parsed = sendSchema.safeParse({
      to: me.email,
      subject: `[TEST] ${form.subject || "Preview"}`,
      preheader: form.preheader,
      html: body.isEmpty ? "" : emailHtml,
      fromName: form.fromName,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the form.");
      return;
    }
    let encodedAttachments;
    try {
      encodedAttachments = await encodeCurrentAttachments();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not read attachment files.",
      );
      return;
    }
    const { fromName, preheader, ...rest } = parsed.data;
    send(
      {
        ...rest,
        fromName: fromName || undefined,
        preheader: preheader || undefined,
        attachments: encodedAttachments,
      },
      {
        onSuccess: () => {
          onSentSingle({
            id: `test-${Date.now()}`,
            sentAt: new Date().toISOString(),
            subject: rest.subject,
            recipient: rest.to,
            senderName: fromName || DEFAULT_SENDER_NAME,
            isTest: true,
          });
        },
      },
    );
  };

  const headlineCount = summary.hasSegments
    ? `${summary.selectedSegments.length} segment${summary.selectedSegments.length === 1 ? "" : "s"}${
        summary.totalKnown > 0 ? ` + ${summary.totalKnown}` : ""
      }`
    : `${summary.totalKnown} ${summary.totalKnown === 1 ? "recipient" : "recipients"}`;

  return (
    <div className="space-y-4">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(360px,2fr)] xl:items-start">
        {/* Left column: Audience + Message */}
        <div className="min-w-0 space-y-5">
          <AudienceBuilder state={audience} onChange={setAudience} />

          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle>
                <Pencil className="h-[18px] w-[18px] text-brand-blue" />
                2 · Message
              </CardTitle>
              <CardAction>
                <div className="flex items-center gap-2">
                  <Label className="text-xs text-muted-foreground">
                    Start from
                  </Label>
                  <Select value={sourceId} onValueChange={loadSource}>
                    <SelectTrigger className="h-9 w-[210px]">
                      <SelectValue placeholder="Choose a starter" />
                    </SelectTrigger>
                    <SelectContent>
                      {EXAMPLE_MESSAGES.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.label}
                        </SelectItem>
                      ))}
                      {templates.map((t) => (
                        <SelectItem key={t.id} value={`tpl:${t.id}`}>
                          Template: {t.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardAction>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="send-from">Sender name</Label>
                  <Input
                    id="send-from"
                    placeholder={DEFAULT_SENDER_NAME}
                    value={form.fromName}
                    onChange={(e) =>
                      setForm({ ...form, fromName: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="send-subject">Subject</Label>
                  <Input
                    id="send-subject"
                    value={form.subject}
                    onChange={(e) =>
                      setForm({ ...form, subject: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="send-preheader">
                    Preview line{" "}
                    <span className="font-normal text-muted-foreground">
                      (optional, shown after the subject in the inbox)
                    </span>
                  </Label>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {form.preheader.length} / 200
                  </span>
                </div>
                <Input
                  id="send-preheader"
                  maxLength={200}
                  value={form.preheader}
                  onChange={(e) =>
                    setForm({ ...form, preheader: e.target.value })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="send-body">Body</Label>
                <RichTextEditor
                  key={editorKey}
                  id="send-body"
                  initialContent={editorSeedHtml}
                  onChange={(html, isEmpty) => setBody({ html, isEmpty })}
                />
                <p className="text-xs text-muted-foreground">
                  To add a button, make a link, then press the button icon while
                  the cursor is on it. Use the image icon to embed inline
                  images, or click any variable chip to insert it at the cursor.
                </p>
              </div>

              <div className="space-y-2.5 border-t border-admin-line-soft pt-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="flex items-center gap-1.5">
                    <Paperclip className="h-3.5 w-3.5 text-brand-blue" />
                    Attachments{" "}
                    <span className="font-normal text-muted-foreground">
                      (PDF, images, CSV, XLSX, DOCX)
                    </span>
                  </Label>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {formatAttachmentSize(totalAttachmentBytes)} / 15 MB
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={attachmentInputRef}
                    type="file"
                    multiple
                    accept={ATTACHMENT_ACCEPT}
                    className="hidden"
                    onChange={handleAttachFiles}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => attachmentInputRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Attach files
                  </Button>
                  <span className="text-xs text-muted-foreground">
                    Up to 10 MB per file, 15 MB total.
                  </span>
                </div>

                {attachments.length > 0 && (
                  <ul className="flex flex-wrap gap-1.5">
                    {attachments.map((file) => (
                      <li
                        key={file.id}
                        className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-admin-ink"
                      >
                        <AttachmentFileIcon
                          mimeType={file.mimeType}
                          name={file.name}
                          className="h-3.5 w-3.5 shrink-0 text-brand-blue"
                        />
                        <span className="max-w-[200px] truncate font-medium">
                          {file.name}
                        </span>
                        <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                          {formatAttachmentSize(file.size)}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${file.name}`}
                          onClick={() => handleRemoveAttachment(file.id)}
                          className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-admin-muted hover:bg-muted hover:text-admin-ink"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                {attachmentError && (
                  <p className="text-xs font-medium text-danger-fg">
                    {attachmentError}
                  </p>
                )}
              </div>

              <div className="mls-note mls-note-info">
                <Info className="h-4 w-4" />
                <span>
                  Goes out inside the MLS email layout: header, your message,
                  sign-off, and footer. Merge variables resolve per recipient on
                  bulk campaigns.
                </span>
              </div>

              {error && (
                <div className="mls-note mls-note-danger">
                  <Info className="h-4 w-4" />
                  <span>{error}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column: Sticky Recipients Summary + Live Preview */}
        <aside className="min-w-0 space-y-5 xl:sticky xl:top-20">
          <Card className="border-2 border-brand-blue">
            <CardHeader>
              <CardTitle>
                <Users className="h-[18px] w-[18px] text-brand-blue" />
                Recipients
              </CardTitle>
              <CardAction>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={summary.totalKnown === 0 && !summary.hasSegments}
                  onClick={handleOpenReview}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Review list
                </Button>
              </CardAction>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="text-[28px] leading-[34px] font-black tracking-tight tabular-nums text-admin-ink">
                {headlineCount}
              </div>

              {(summary.selectedSegments.length > 0 ||
                summary.totalKnown > 0) && (
                <div className="flex flex-wrap gap-1.5">
                  {summary.selectedSegments.map((seg) => (
                    <Badge
                      key={seg.id}
                      variant="info"
                      className="h-7 gap-1 pr-1.5 text-xs"
                    >
                      {seg.label}
                      <button
                        type="button"
                        aria-label={`Remove ${seg.label}`}
                        onClick={() =>
                          setAudience((prev) => ({
                            ...prev,
                            selectedSegments: prev.selectedSegments.filter(
                              (id) => id !== seg.id,
                            ),
                          }))
                        }
                        className="inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-card/50"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                  {audience.directEmail.trim() && (
                    <Badge
                      variant="neutral"
                      className="h-7 gap-1 pr-1.5 font-mono text-xs"
                    >
                      {audience.directEmail.trim()}
                      <button
                        type="button"
                        aria-label="Clear direct email"
                        onClick={() =>
                          setAudience((prev) => ({ ...prev, directEmail: "" }))
                        }
                        className="inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-card/50"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  )}
                  {audience.pickedUsers.length > 0 && (
                    <Badge
                      variant="neutral"
                      className="h-7 gap-1 pr-1.5 text-xs"
                    >
                      Picked users · {audience.pickedUsers.length}
                      <button
                        type="button"
                        aria-label="Clear picked users"
                        onClick={() =>
                          setAudience((prev) => ({ ...prev, pickedUsers: [] }))
                        }
                        className="inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-card/50"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  )}
                </div>
              )}

              <dl className="grid grid-cols-2 gap-y-1.5 text-xs">
                <dt className="text-muted-foreground">Segments</dt>
                <dd className="text-right font-semibold tabular-nums text-admin-ink">
                  {summary.selectedSegments.length}
                </dd>
                <dt className="text-muted-foreground">Direct / picked / pasted</dt>
                <dd className="text-right font-semibold tabular-nums text-admin-ink">
                  {summary.totalKnown}
                </dd>
                {summary.duplicateCount > 0 && (
                  <>
                    <dt className="text-muted-foreground">Duplicates merged</dt>
                    <dd className="text-right font-semibold tabular-nums text-warning-fg">
                      −{summary.duplicateCount}
                    </dd>
                  </>
                )}
                {summary.excludedCount > 0 && (
                  <>
                    <dt className="text-muted-foreground">Excluded</dt>
                    <dd className="text-right font-semibold tabular-nums text-admin-strong">
                      −{summary.excludedCount}
                    </dd>
                  </>
                )}
              </dl>

              <div className="flex flex-col gap-2">
                <Can do="email:write" fallback="disable">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isPending || !me?.email}
                    onClick={handleSendTestToMe}
                  >
                    <Mail className="h-4 w-4" />
                    Send a test to me
                  </Button>
                </Can>

                <Can do="email:write" fallback="disable">
                  <Button
                    type="button"
                    className="h-12"
                    disabled={isPending}
                    onClick={handleOpenReview}
                  >
                    {isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    {summary.totalKnown === 1 && !summary.hasSegments
                      ? "Review and send"
                      : `Review and send (${headlineCount})`}
                  </Button>
                </Can>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                <Eye className="h-[18px] w-[18px] text-brand-blue" />
                Preview
              </CardTitle>
            </CardHeader>
            <CardContent className="bg-muted/50">
              <EmailPreview
                subject={form.subject}
                preheader={form.preheader}
                bodyHtml={body.isEmpty ? "" : emailHtml}
                attachments={attachments}
                sampleRecipients={sampleRecipients}
                onUnknownVariablesChange={setUnknownVariables}
              />
            </CardContent>
          </Card>
        </aside>
      </div>

      <EmailReviewDialog
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        subject={form.subject}
        fromName={form.fromName || DEFAULT_SENDER_NAME}
        summary={summary}
        resolved={resolvedAudience}
        isResolving={isResolving}
        attachments={attachments}
        isSending={isPending}
        onRemoveRecipient={handleRemoveRecipient}
        onConfirmSend={handleConfirmSend}
      />
    </div>
  );
}

/**
 * Email templates kept in the database, plus the email composer (live
 * single-recipient send + Bulk Audience UI shell) and sent history shell.
 */
export default function EmailsPage() {
  const { data: templates = [], isLoading } = useEmailTemplates();
  const [editing, setEditing] = useState<EmailTemplate | null>(null);
  const [creating, setCreating] = useState(false);
  const [templateSearch, setTemplateSearch] = useState("");
  const [sessionSends, setSessionSends] = useState<SessionSentEmail[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);

  const searchParams = useSearchParams();
  const prefillTo = searchParams.get("to") ?? "";
  const prefillSubject = searchParams.get("subject") ?? "";
  const requestedTab = searchParams.get("tab");

  const [activeTab, setActiveTab] = useState<string>(
    requestedTab === "send" ||
      requestedTab === "templates" ||
      requestedTab === "history"
      ? requestedTab
      : prefillTo
        ? "send"
        : "templates",
  );
  const [seedVersion, setSeedVersion] = useState(0);
  const [composerSeed, setComposerSeed] = useState<{
    key: string;
    to: string;
    subject?: string;
    bodyHtml?: string;
  }>(() => ({
    key: `${prefillTo}|${prefillSubject}`,
    to: prefillTo,
    subject: prefillSubject || undefined,
  }));

  const filteredTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    if (!q) return templates;
    return templates.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q),
    );
  }, [templates, templateSearch]);

  const handleUseInComposer = (template: EmailTemplate) => {
    const nextVersion = seedVersion + 1;
    setSeedVersion(nextVersion);
    setComposerSeed({
      key: `tpl-${template.id}-${nextVersion}`,
      to: prefillTo,
      subject: template.subject,
      bodyHtml: template.body,
    });
    setActiveTab("send");
  };

  return (
    <div className="space-y-5">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <span className="mls-eyebrow">Configuration</span>
            <h1 className="flex items-center gap-2.5 text-[28px] leading-[34px] font-black tracking-tight text-admin-ink">
              <Mail className="h-6 w-6 text-brand-blue" />
              Emails
            </h1>
          </div>

          <TabsList>
            <TabsTrigger value="send">
              <Send className="h-3.5 w-3.5" />
              Send an email
            </TabsTrigger>
            <TabsTrigger value="templates">
              <FileText className="h-3.5 w-3.5" />
              Templates
            </TabsTrigger>
            <TabsTrigger value="history">
              <History className="h-3.5 w-3.5" />
              Sent history
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="templates" className="mt-0 space-y-4">
          <div className="mls-note mls-note-info">
            <Info className="h-4 w-4" />
            <span>
              Built-in emails (sign-in codes, receipts, tracking updates) can’t
              be changed here. The server uses a database template only when it
              has no built-in email of the same name; edits take effect
              immediately.
            </span>
          </div>

          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-[340px]">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-admin-muted" />
                <Input
                  type="search"
                  aria-label="Search templates"
                  placeholder="Template name or subject"
                  className="pl-9"
                  value={templateSearch}
                  onChange={(e) => setTemplateSearch(e.target.value)}
                />
              </div>
              <CardAction>
                <Can do="email:write" fallback="disable">
                  <Button onClick={() => setCreating(true)}>
                    <Plus className="h-4 w-4" />
                    New template
                  </Button>
                </Can>
              </CardAction>
            </CardHeader>

            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Last edited</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-48 text-center">
                        <Loader2 className="mx-auto h-7 w-7 animate-spin text-brand-blue" />
                      </TableCell>
                    </TableRow>
                  ) : filteredTemplates.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-48 text-center">
                        <div className="flex flex-col items-center gap-2 text-muted-foreground">
                          <Mail className="h-9 w-9 opacity-25" />
                          <p className="text-sm font-semibold text-admin-strong">
                            {templates.length === 0
                              ? "No custom templates yet."
                              : "No templates match your search."}
                          </p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredTemplates.map((template) => (
                      <TableRow key={template.id}>
                        <TableCell className="font-mono text-sm font-bold text-admin-ink">
                          {template.name}
                        </TableCell>
                        <TableCell className="text-sm text-admin-ink">
                          {template.subject}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={templateTypeBadgeVariant(template.type)}
                          >
                            {formatTemplateType(template.type)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatDateTime(template.updatedAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Can do="email:write" fallback="disable">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setEditing(template)}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </Button>
                            </Can>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleUseInComposer(template)}
                            >
                              <Send className="h-3.5 w-3.5" />
                              Use in composer
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="send" className="mt-0">
          <EmailComposer
            key={composerSeed.key}
            initialTo={composerSeed.to}
            initialSubject={composerSeed.subject}
            initialBodyHtml={composerSeed.bodyHtml}
            templates={templates}
            onSentSingle={(entry) =>
              setSessionSends((prev) => [entry, ...prev])
            }
            onCampaignCreated={(campaignId) => {
              setSelectedCampaignId(campaignId);
              setActiveTab("history");
            }}
          />
        </TabsContent>

        <TabsContent value="history" className="mt-0">
          <EmailHistoryTab
            key={selectedCampaignId ?? "history"}
            sessionSends={sessionSends}
            initialSelectedCampaignId={selectedCampaignId}
          />
        </TabsContent>
      </Tabs>

      <TemplateDialog
        open={creating || !!editing}
        template={editing}
        onOpenChange={(open) => {
          if (!open) {
            setCreating(false);
            setEditing(null);
          }
        }}
      />
    </div>
  );
}
