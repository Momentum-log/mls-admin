"use client";

import { useEffect, useRef, useState } from "react";
import { RichTextEditor } from "@/components/emails/rich-text-editor";
import {
  useContactMessage,
  useContactMessages,
  useLogCustomerReply,
  useReplyToContactMessage,
  useUpdateContactStatus,
} from "@/hooks/admin/use-contact-messages";
import { useDebounce } from "@/hooks/use-debounce";
import { useCan } from "@/components/auth/can";
import type { ContactStatus } from "@/types/contact";
import { formatDateTime, formatRelativeTime } from "@/utils/format-date";
import { Pager } from "@/components/admin/pager";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  CheckCircle2,
  ClipboardList,
  Eye,
  Info,
  Loader2,
  MessageSquare,
  Reply,
  RotateCcw,
  Search,
  Send,
} from "lucide-react";
import { cn } from "@/lib/utils";

const STATUS_FILTERS: { value: ContactStatus | "ALL"; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "NEW", label: "New" },
  { value: "READ", label: "Read" },
  { value: "REPLIED", label: "Answered" },
  { value: "RESOLVED", label: "Resolved" },
];

function ContactStatusPill({ status }: { status: ContactStatus }) {
  switch (status) {
    case "NEW":
      return <StatusBadge kind="flow" status="NEW" />;
    case "READ":
      return <StatusBadge kind="flow" status="READ" tone="info" label="Read" />;
    case "REPLIED":
      return <StatusBadge kind="flow" status="ANSWERED" />;
    case "RESOLVED":
      return <StatusBadge kind="flow" status="RESOLVED" />;
  }
}

/**
 * Split-pane inbox for contact-form cases. Opening a case marks it Read;
 * replying emails the customer in the Momentum design; inbound customer
 * emails can be logged manually onto the thread.
 */
export default function MessagesPage() {
  const [status, setStatus] = useState<ContactStatus | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const limit = 20;

  const { data, isLoading } = useContactMessages({
    status: status === "ALL" ? undefined : status,
    search: debouncedSearch,
    page,
    limit,
  });
  const messages = data?.data ?? [];

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="space-y-1">
        <span className="mls-eyebrow block">Growth</span>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="flex items-center gap-2.5 text-[26px] leading-[32px] font-bold tracking-[-0.02em] text-admin-ink">
            <MessageSquare className="size-6 text-primary" />
            Messages
          </h1>
          {data && data.newCount > 0 && (
            <Badge variant="warning">{data.newCount} new</Badge>
          )}
        </div>
        <p className="text-sm text-admin-subtle">
          Contact-form cases. Opening a case marks it Read; replying emails the
          customer in the Momentum design.
        </p>
      </div>

      {/* Split-pane Inbox */}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(320px,410px)_1fr]">
        {/* Left pane: Case list */}
        <Card className="flex flex-col overflow-hidden" aria-label="Cases">
          <div className="space-y-2.5 border-b border-admin-line-soft p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-admin-muted" />
              <Input
                type="search"
                className="pl-9"
                placeholder="Name, email or subject"
                aria-label="Search cases"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div
              role="group"
              aria-label="Filter by status"
              className="flex flex-wrap gap-1.5"
            >
              {STATUS_FILTERS.map((f) => {
                const active = status === f.value;
                return (
                  <button
                    key={f.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setStatus(f.value);
                      setPage(1);
                    }}
                    className={cn(
                      "inline-flex h-8 items-center gap-1 rounded-full border px-2.5 text-xs font-semibold transition-colors",
                      active
                        ? "border-primary bg-admin-tint text-primary"
                        : "border-border bg-card text-admin-strong hover:bg-muted",
                    )}
                  >
                    <span>{f.label}</span>
                    {f.value === "NEW" && data && data.newCount > 0 && (
                      <span className="tabular-nums opacity-80">
                        {data.newCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {isLoading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="size-6 animate-spin text-primary" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center gap-1.5 px-4 text-center text-admin-muted">
              <MessageSquare className="size-8 opacity-40" />
              <p className="text-sm font-medium">No messages here.</p>
            </div>
          ) : (
            <ul className="max-h-[600px] divide-y divide-admin-line-soft overflow-y-auto p-1.5">
              {messages.map((m) => {
                const selected = openId === m.id;
                const isNew = m.status === "NEW";
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      aria-current={selected ? "true" : undefined}
                      onClick={() => setOpenId(m.id)}
                      className={cn(
                        "flex w-full flex-col gap-1 rounded-xl px-3 py-2.5 text-left transition-colors",
                        selected ? "bg-admin-tint" : "hover:bg-muted/60",
                      )}
                    >
                      <span className="flex w-full items-center justify-between gap-2">
                        <span
                          className={cn(
                            "truncate text-sm text-admin-ink",
                            isNew ? "font-extrabold" : "font-semibold",
                          )}
                        >
                          {m.name}
                        </span>
                        <span className="shrink-0 text-xs text-admin-muted tabular-nums">
                          {formatRelativeTime(m.createdAt)}
                        </span>
                      </span>
                      <span className="flex w-full items-center justify-between gap-2">
                        <span className="truncate text-[13px] text-admin-strong">
                          {m.subject}
                        </span>
                        <ContactStatusPill status={m.status} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <Pager
            page={page}
            pagination={data?.pagination}
            onPageChange={setPage}
            isLoading={isLoading}
          />
        </Card>

        {/* Right pane: Active conversation */}
        {openId ? (
          <ConversationPane key={openId} id={openId} />
        ) : (
          <Card className="flex min-h-[460px] flex-col items-center justify-center gap-2 p-8 text-center text-admin-muted">
            <MessageSquare className="size-10 opacity-30" />
            <p className="text-sm font-semibold text-admin-strong">
              Select a case to view the conversation
            </p>
            <p className="max-w-sm text-xs text-admin-subtle">
              Opening a New case marks it Read automatically. Replies are
              emailed to the customer from the company address.
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}

function ConversationPane({ id }: { id: string }) {
  const { data: message, isLoading } = useContactMessage(id);
  const { mutate: setStatus, isPending: isUpdating } = useUpdateContactStatus();
  const { mutate: reply, isPending: isReplying } = useReplyToContactMessage();
  const { mutate: logReply, isPending: isLogging } = useLogCustomerReply();
  const { can } = useCan();
  const canWrite = can("inquiries:write");

  const [mode, setMode] = useState<"reply" | "log">("reply");
  const [draft, setDraft] = useState({ html: "", empty: true });
  const [editorKey, setEditorKey] = useState(0);
  const [logText, setLogText] = useState("");
  const autoRead = useRef<string | null>(null);

  // Opening a new case marks it read, once per case.
  useEffect(() => {
    if (
      !message ||
      !canWrite ||
      message.status !== "NEW" ||
      autoRead.current === message.id
    ) {
      return;
    }
    autoRead.current = message.id;
    setStatus({ id: message.id, status: "READ", silent: true });
  }, [message, canWrite, setStatus]);

  const send = (): void => {
    if (draft.empty) return;
    reply(
      { id, bodyHtml: draft.html },
      {
        onSuccess: () => {
          setDraft({ html: "", empty: true });
          setEditorKey((k) => k + 1);
        },
      },
    );
  };

  const saveLog = (): void => {
    if (!logText.trim()) return;
    logReply(
      { id, body: logText.trim() },
      {
        onSuccess: () => {
          setLogText("");
          setMode("reply");
        },
      },
    );
  };

  const change = (nextStatus: ContactStatus): void => {
    if (message) setStatus({ id: message.id, status: nextStatus });
  };

  if (isLoading || !message) {
    return (
      <Card className="flex min-h-[460px] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-primary" />
      </Card>
    );
  }

  return (
    <Card className="flex flex-col overflow-hidden" aria-labelledby="cv-h">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-admin-line-soft px-[18px] py-3.5">
        <div className="min-w-0 space-y-0.5">
          <h2 id="cv-h" className="text-base font-bold text-admin-ink">
            {message.subject}
          </h2>
          <p className="text-xs text-admin-subtle">
            {message.name} · {message.email}
            {message.phone ? ` · ${message.phone}` : ""} · Received{" "}
            {formatDateTime(message.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ContactStatusPill status={message.status} />
          {canWrite && (
            <>
              {message.status === "NEW" && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isUpdating}
                  onClick={() => change("READ")}
                >
                  <Eye className="size-3.5" />
                  Mark read
                </Button>
              )}
              {message.status === "RESOLVED" ? (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={isUpdating}
                  onClick={() => change("READ")}
                >
                  <RotateCcw className="size-3.5" />
                  Reopen
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isUpdating}
                  onClick={() => change("RESOLVED")}
                >
                  <CheckCircle2 className="size-3.5" />
                  Mark resolved
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Thread Body */}
      <div className="flex max-h-[460px] flex-col gap-3 overflow-y-auto bg-background p-[18px]">
        {/* Initial customer submission */}
        <article className="max-w-[82%] self-start rounded-2xl rounded-bl-sm border border-border bg-card px-4 py-3 text-sm leading-relaxed text-admin-ink">
          <span className="mb-1.5 block text-xs text-admin-muted">
            {message.name} · contact form · {formatDateTime(message.createdAt)}
          </span>
          <p className="whitespace-pre-wrap">{message.message}</p>
        </article>

        {/* Thread replies */}
        {(message.replies ?? []).map((r) =>
          r.direction === "INBOUND" ? (
            <article
              key={r.id}
              className="mls-note-cust max-w-[82%] self-start rounded-2xl rounded-bl-sm px-4 py-3 text-sm leading-relaxed"
            >
              <span className="mb-1.5 block text-xs opacity-80">
                Customer reply · logged
                {r.sentByName ? ` by ${r.sentByName}` : ""} ·{" "}
                {formatDateTime(r.createdAt)}
              </span>
              <p className="whitespace-pre-wrap">{r.body}</p>
            </article>
          ) : (
            <article
              key={r.id}
              className="max-w-[82%] self-end rounded-2xl rounded-br-sm bg-primary px-4 py-3 text-sm leading-relaxed text-primary-foreground"
            >
              <span className="mb-1.5 block text-xs text-primary-foreground/75">
                {r.sentByName || "Our reply"} · emailed ·{" "}
                {formatDateTime(r.createdAt)}
              </span>
              {r.bodyHtml ? (
                // Sanitized by the server to a short list of formatting tags.
                <div
                  className="mls-editor text-sm [&_a]:text-primary-foreground [&_blockquote]:bg-card/15 [&_blockquote]:text-primary-foreground"
                  dangerouslySetInnerHTML={{ __html: r.bodyHtml }}
                />
              ) : (
                <p className="whitespace-pre-wrap">{r.body}</p>
              )}
            </article>
          ),
        )}
      </div>

      {/* Composer */}
      {canWrite && (
        <div className="space-y-3 border-t border-admin-line-soft bg-card px-[18px] py-3.5">
          <div
            role="tablist"
            aria-label="Composer mode"
            className="inline-flex h-10 items-center rounded-xl bg-muted p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "reply"}
              onClick={() => setMode("reply")}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-[10px] px-3 text-[13px] font-semibold transition-colors",
                mode === "reply"
                  ? "bg-card text-primary shadow-xs"
                  : "text-admin-subtle hover:text-admin-ink",
              )}
            >
              <Reply className="size-3.5" />
              Reply to customer
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "log"}
              onClick={() => setMode("log")}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-[10px] px-3 text-[13px] font-semibold transition-colors",
                mode === "log"
                  ? "bg-card text-primary shadow-xs"
                  : "text-admin-subtle hover:text-admin-ink",
              )}
            >
              <ClipboardList className="size-3.5" />
              Log a customer reply
            </button>
          </div>

          {mode === "reply" ? (
            <>
              <RichTextEditor
                key={`${message.id}-${editorKey}`}
                initialContent=""
                showVariables={false}
                allowImages={false}
                onChange={(html, empty) => setDraft({ html, empty })}
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="mls-note mls-note-cust py-2">
                  <Eye className="size-4" />
                  <span>
                    Emailed to {message.name} with their message quoted; case
                    becomes Answered.
                  </span>
                </div>
                <Button onClick={send} disabled={isReplying || draft.empty}>
                  {isReplying ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Send className="size-4" />
                  )}
                  Send reply
                </Button>
              </div>
            </>
          ) : (
            <>
              <Textarea
                rows={4}
                value={logText}
                maxLength={10000}
                placeholder="Paste the reply the customer sent by email"
                aria-label="Customer reply"
                onChange={(e) => setLogText(e.target.value)}
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="mls-note mls-note-info py-2">
                  <Info className="size-4" />
                  <span>
                    Not emailed; saved to thread and case goes back to New.
                  </span>
                </div>
                <Button
                  onClick={saveLog}
                  disabled={isLogging || !logText.trim()}
                >
                  {isLogging ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <ClipboardList className="size-4" />
                  )}
                  Add to thread
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </Card>
  );
}
