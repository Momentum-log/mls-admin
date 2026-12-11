"use client";

import { useEffect, useRef, useState } from "react";
import { useUsers } from "@/hooks/users/use-users";
import { useEmailSegments } from "@/hooks/admin/use-email-templates";
import { usePermissions } from "@/hooks/use-permissions";
import type { User } from "@/types/user";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  Ban,
  Building2,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Handshake,
  Info,
  Layers,
  Loader2,
  MailCheck,
  MessageSquare,
  Package,
  Search,
  Sparkles,
  Target,
  User as UserIcon,
  Users,
  X,
} from "lucide-react";

export type AudienceWay = "people" | "segments" | "paste";

export interface EmailSegmentDef {
  id: string;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const EMAIL_SEGMENTS: EmailSegmentDef[] = [
  { id: "all_users", label: "All users", hint: "Every registered account", icon: Users },
  { id: "never_shipped", label: "Signed up, never shipped", hint: "Zero shipments created", icon: Package },
  { id: "lapsed_90d", label: "Shipped before, none recently", hint: "No shipment in 90 days", icon: Clock },
  { id: "unverified", label: "Unverified email", hint: "Email not yet confirmed", icon: MailCheck },
  { id: "business", label: "Business accounts", hint: "Approved business tier", icon: Building2 },
  { id: "individual", label: "Individual accounts", hint: "Personal accounts", icon: UserIcon },
  { id: "new_this_month", label: "New this month", hint: "Joined in the last 30 days", icon: Sparkles },
  { id: "marketing_leads", label: "Marketing leads", hint: "Quote estimate emails, incl. guests", icon: Target },
  { id: "contact_messages", label: "Sent a contact message", hint: "Reached out via contact form", icon: MessageSquare },
  { id: "partner_enquiries", label: "Partner-enquiry contacts", hint: "Submitted a partner enquiry", icon: Handshake },
];

export interface PickedUser {
  id: string;
  name: string;
  email: string;
  userCode?: string;
  status: User["status"];
  isVerified: boolean;
}

export interface AudienceExclusions {
  banned: boolean;
  unverified: boolean;
  optedOut: boolean;
}

export interface AudienceState {
  directEmail: string;
  pickedUsers: PickedUser[];
  selectedSegments: string[];
  pastedRaw: string;
  exclusions: AudienceExclusions;
}

export interface ParsedPasteResult {
  valid: string[];
  duplicates: number;
  malformed: string[];
}

const SIMPLE_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Parses a pasted list of email addresses separated by newlines, commas, or
 * semicolons into valid unique addresses, duplicate count, and malformed items.
 */
export function parsePastedEmails(raw: string): ParsedPasteResult {
  if (!raw.trim()) return { valid: [], duplicates: 0, malformed: [] };
  const tokens = raw
    .split(/[\n,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const valid: string[] = [];
  const malformed: string[] = [];
  let duplicates = 0;

  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (!SIMPLE_EMAIL_RE.test(lower)) {
      malformed.push(token);
      continue;
    }
    if (seen.has(lower)) {
      duplicates += 1;
      continue;
    }
    seen.add(lower);
    valid.push(lower);
  }

  return { valid, duplicates, malformed };
}

export interface ResolvedRecipientRow {
  email: string;
  name: string;
  sources: string[];
  flag?: "Banned" | "Unverified" | "No account";
  userId?: string;
}

export interface AudienceSummary {
  rows: ResolvedRecipientRow[];
  totalKnown: number;
  excludedCount: number;
  duplicateCount: number;
  malformedCount: number;
  selectedSegments: EmailSegmentDef[];
  hasSegments: boolean;
  /** True when sending requires the upcoming bulk campaign endpoint. */
  isBulk: boolean;
  /** Populated only when there is exactly 1 valid recipient and 0 segments. */
  singleRecipientEmail: string | null;
}

export function summarizeAudience(state: AudienceState): AudienceSummary {
  const map = new Map<string, ResolvedRecipientRow>();
  const excludedEmails = new Set<string>();
  let duplicateCount = 0;

  for (const user of state.pickedUsers) {
    if (
      (state.exclusions.banned && user.status === "BANNED") ||
      (state.exclusions.unverified && !user.isVerified)
    ) {
      excludedEmails.add(user.email.toLowerCase());
    }
  }

  const directTrimmed = state.directEmail.trim().toLowerCase();
  if (
    directTrimmed &&
    SIMPLE_EMAIL_RE.test(directTrimmed) &&
    !excludedEmails.has(directTrimmed)
  ) {
    map.set(directTrimmed, {
      email: directTrimmed,
      name: "Direct address",
      sources: ["Direct"],
    });
  }

  for (const user of state.pickedUsers) {
    const key = user.email.toLowerCase();
    if (excludedEmails.has(key)) continue;

    const existing = map.get(key);
    const flag =
      user.status === "BANNED"
        ? "Banned"
        : !user.isVerified
          ? "Unverified"
          : undefined;
    if (existing) {
      duplicateCount += 1;
      existing.name = user.name || existing.name;
      existing.userId = user.id;
      existing.flag = flag;
      if (!existing.sources.includes("Picked user")) {
        existing.sources.push("Picked user");
      }
    } else {
      map.set(key, {
        email: key,
        name: user.name || user.email,
        sources: ["Picked user"],
        flag,
        userId: user.id,
      });
    }
  }

  const parsedPaste = parsePastedEmails(state.pastedRaw);
  duplicateCount += parsedPaste.duplicates;

  for (const email of parsedPaste.valid) {
    if (excludedEmails.has(email)) continue;
    const existing = map.get(email);
    if (existing) {
      duplicateCount += 1;
      if (!existing.sources.includes("Pasted")) {
        existing.sources.push("Pasted");
      }
    } else {
      map.set(email, {
        email,
        name: "—",
        sources: ["Pasted"],
        flag: "No account",
      });
    }
  }

  const excludedCount = excludedEmails.size;

  const rows = Array.from(map.values());
  const selectedSegments = EMAIL_SEGMENTS.filter((s) =>
    state.selectedSegments.includes(s.id),
  );
  const hasSegments = selectedSegments.length > 0;
  const totalKnown = rows.length;
  const isBulk = hasSegments || totalKnown > 1;
  const singleRecipientEmail =
    !hasSegments && totalKnown === 1 ? rows[0].email : null;

  return {
    rows,
    totalKnown,
    excludedCount,
    duplicateCount,
    malformedCount: parsedPaste.malformed.length,
    selectedSegments,
    hasSegments,
    isBulk,
    singleRecipientEmail,
  };
}

function useClickOutside(
  ref: React.RefObject<HTMLElement | null>,
  active: boolean,
  onClose: () => void,
) {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!active) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        onCloseRef.current();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [ref, active]);
}

function UsersMultiSelectDropdown({
  pickedUsers,
  onChangePicked,
}: {
  pickedUsers: PickedUser[];
  onChangePicked: (next: PickedUser[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);

  useClickOutside(containerRef, open, () => setOpen(false));

  const { hasPermission } = usePermissions();
  const canReadUsers = hasPermission("user:read");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const { data: usersData, isFetching: usersLoading } = useUsers(
    {
      page,
      limit: 10,
      search: debouncedSearch || undefined,
    },
    { enabled: open && canReadUsers },
  );

  const users = usersData?.users ?? [];
  const totalUsers = usersData?.pagination.total ?? 0;
  const totalPages = Math.max(1, usersData?.pagination.totalPages ?? 1);

  const pickedIdSet = new Set(pickedUsers.map((u) => u.id));
  const allOnPageSelected =
    users.length > 0 && users.every((u) => pickedIdSet.has(u.id));

  const toggleUser = (user: User) => {
    if (pickedIdSet.has(user.id)) {
      onChangePicked(pickedUsers.filter((u) => u.id !== user.id));
    } else {
      onChangePicked([
        ...pickedUsers,
        {
          id: user.id,
          name: user.name,
          email: user.email,
          userCode: user.userCode,
          status: user.status,
          isVerified: user.is_verified,
        },
      ]);
    }
  };

  const toggleAllOnPage = () => {
    if (allOnPageSelected) {
      const pageIds = new Set(users.map((u) => u.id));
      onChangePicked(pickedUsers.filter((u) => !pageIds.has(u.id)));
    } else {
      const next = [...pickedUsers];
      for (const user of users) {
        if (!pickedIdSet.has(user.id)) {
          next.push({
            id: user.id,
            name: user.name,
            email: user.email,
            userCode: user.userCode,
            status: user.status,
            isVerified: user.is_verified,
          });
        }
      }
      onChangePicked(next);
    }
  };

  return (
    <div ref={containerRef} className="relative space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor="users-dropdown-trigger">Pick registered users</Label>
        {pickedUsers.length > 0 && (
          <button
            type="button"
            onClick={() => onChangePicked([])}
            className="text-xs font-semibold text-brand-blue hover:text-brand-blue-hover hover:underline"
          >
            Clear all ({pickedUsers.length})
          </button>
        )}
      </div>

      <button
        id="users-dropdown-trigger"
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        data-state={open ? "open" : "closed"}
        onClick={() => setOpen((o) => !o)}
        className="mls-field flex h-10 w-full items-center justify-between gap-2 rounded-[10px] px-3 text-left text-sm"
      >
        <span className="flex min-w-0 items-center gap-2">
          <Users className="h-4 w-4 shrink-0 text-admin-muted" />
          <span
            className={cn(
              "truncate",
              pickedUsers.length > 0
                ? "font-semibold text-admin-ink"
                : "text-muted-foreground",
            )}
          >
            {pickedUsers.length > 0
              ? `${pickedUsers.length} ${pickedUsers.length === 1 ? "user" : "users"} selected`
              : "Search and select registered users…"}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          {pickedUsers.length > 0 && (
            <Badge variant="info">{pickedUsers.length}</Badge>
          )}
          <ChevronDown
            className={cn(
              "h-4 w-4 text-admin-muted transition-transform",
              open && "rotate-180",
            )}
          />
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-multiselectable="true"
          className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-border bg-card shadow-lg"
        >
          {!canReadUsers ? (
            <div className="p-3">
              <div className="mls-note mls-note-info">
                <Info className="h-4 w-4" />
                <span>
                  Requires <code className="font-mono font-semibold">user:read</code>{" "}
                  permission to browse registered users; use Paste emails instead.
                </span>
              </div>
            </div>
          ) : (
            <>
              <div className="border-b border-admin-line-soft bg-background p-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-admin-muted" />
                  <Input
                    autoFocus
                    type="search"
                    aria-label="Search registered users"
                    placeholder="Search by name, email, or user code…"
                    className="h-9 pl-9"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                  <span className="text-muted-foreground tabular-nums">
                    {usersLoading ? "Searching…" : `${totalUsers.toLocaleString()} total`}
                  </span>
                  <button
                    type="button"
                    disabled={users.length === 0}
                    onClick={toggleAllOnPage}
                    className="font-semibold text-brand-blue hover:text-brand-blue-hover hover:underline disabled:opacity-40"
                  >
                    {allOnPageSelected ? "Clear page" : "Select all on this page"}
                  </button>
                </div>
              </div>

              <div className="max-h-64 overflow-y-auto p-1.5">
                {usersLoading && users.length === 0 ? (
                  <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin text-brand-blue" />
                    Loading users…
                  </div>
                ) : users.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted-foreground">
                    No matching users found.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {users.map((user) => {
                      const checked = pickedIdSet.has(user.id);
                      return (
                        <li key={user.id}>
                          <label
                            className={cn(
                              "flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors",
                              checked
                                ? "bg-admin-tint text-admin-ink"
                                : "hover:bg-muted/60",
                            )}
                          >
                            <input
                              type="checkbox"
                              className="h-4 w-4 shrink-0 rounded accent-brand-blue"
                              checked={checked}
                              onChange={() => toggleUser(user)}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-xs font-semibold text-admin-ink">
                                {user.name || "Unnamed user"}
                              </div>
                              <div className="truncate font-mono text-[11px] text-muted-foreground">
                                {user.email}
                                {user.userCode ? ` · ${user.userCode}` : ""}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              {!user.is_verified && (
                                <Badge variant="warning">Unverified</Badge>
                              )}
                              <Badge
                                variant={
                                  user.status === "BANNED"
                                    ? "danger"
                                    : user.status === "ACTIVE"
                                      ? "success"
                                      : "warning"
                                }
                              >
                                {user.status.charAt(0) +
                                  user.status.slice(1).toLowerCase()}
                              </Badge>
                            </div>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-admin-line-soft bg-background px-2.5 py-2 text-xs">
                <span className="text-muted-foreground tabular-nums">
                  Page {page} of {totalPages}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2"
                    disabled={page <= 1 || usersLoading}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2"
                    disabled={page >= totalPages || usersLoading}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {pickedUsers.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {pickedUsers.map((user) => (
            <Badge
              key={user.id}
              variant="info"
              className="h-7 max-w-full gap-1 pr-1.5 text-xs"
            >
              <span className="truncate">
                {user.name ? `${user.name} (${user.email})` : user.email}
              </span>
              <button
                type="button"
                aria-label={`Remove ${user.email}`}
                onClick={() =>
                  onChangePicked(pickedUsers.filter((u) => u.id !== user.id))
                }
                className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full hover:bg-card/50"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

function SegmentsMultiSelectDropdown({
  selectedSegments,
  onChangeSegments,
}: {
  selectedSegments: string[];
  onChangeSegments: (next: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { data: liveSegments = [] } = useEmailSegments();
  const countById = new Map(liveSegments.map((s) => [s.id, s.count]));

  useClickOutside(containerRef, open, () => setOpen(false));

  const selectedSet = new Set(selectedSegments);
  const selectedDefs = EMAIL_SEGMENTS.filter((s) => selectedSet.has(s.id));

  const toggleSegment = (id: string) => {
    if (selectedSet.has(id)) {
      onChangeSegments(selectedSegments.filter((s) => s !== id));
    } else {
      onChangeSegments([...selectedSegments, id]);
    }
  };

  return (
    <div ref={containerRef} className="relative space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor="segments-dropdown-trigger">Audience segments</Label>
        {selectedSegments.length > 0 && (
          <button
            type="button"
            onClick={() => onChangeSegments([])}
            className="text-xs font-semibold text-brand-blue hover:text-brand-blue-hover hover:underline"
          >
            Clear all ({selectedSegments.length})
          </button>
        )}
      </div>

      <button
        id="segments-dropdown-trigger"
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        data-state={open ? "open" : "closed"}
        onClick={() => setOpen((o) => !o)}
        className="mls-field flex h-10 w-full items-center justify-between gap-2 rounded-[10px] px-3 text-left text-sm"
      >
        <span className="flex min-w-0 items-center gap-2">
          <Layers className="h-4 w-4 shrink-0 text-admin-muted" />
          <span
            className={cn(
              "truncate",
              selectedSegments.length > 0
                ? "font-semibold text-admin-ink"
                : "text-muted-foreground",
            )}
          >
            {selectedSegments.length > 0
              ? `${selectedSegments.length} ${selectedSegments.length === 1 ? "segment" : "segments"} selected`
              : "Select one or more segments…"}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          {selectedSegments.length > 0 && (
            <Badge variant="info">{selectedSegments.length}</Badge>
          )}
          <ChevronDown
            className={cn(
              "h-4 w-4 text-admin-muted transition-transform",
              open && "rotate-180",
            )}
          />
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-multiselectable="true"
          className="absolute z-30 mt-1 max-h-72 w-full overflow-y-auto rounded-xl border border-border bg-card p-1.5 shadow-lg"
        >
          <ul className="space-y-1">
            {EMAIL_SEGMENTS.map((seg) => {
              const Icon = seg.icon;
              const active = selectedSet.has(seg.id);
              return (
                <li key={seg.id}>
                  <label
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 transition-colors",
                      active ? "bg-admin-tint" : "hover:bg-muted/60",
                    )}
                  >
                    <input
                      type="checkbox"
                      className="h-4 w-4 shrink-0 rounded accent-brand-blue"
                      checked={active}
                      onChange={() => toggleSegment(seg.id)}
                    />
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        active ? "text-brand-blue" : "text-admin-muted",
                      )}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-admin-ink">
                        {seg.label}
                      </span>
                      <span className="block truncate text-[11px] text-muted-foreground">
                        {seg.hint}
                      </span>
                    </span>
                    {countById.has(seg.id) && (
                      <Badge variant="neutral" className="shrink-0 tabular-nums">
                        {countById.get(seg.id)?.toLocaleString()}
                      </Badge>
                    )}
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {selectedDefs.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedDefs.map((seg) => (
            <Badge
              key={seg.id}
              variant="info"
              className="h-7 gap-1 pr-1.5 text-xs"
            >
              <span>{seg.label}</span>
              <button
                type="button"
                aria-label={`Remove ${seg.label}`}
                onClick={() => toggleSegment(seg.id)}
                className="inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-card/50"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

export function AudienceBuilder({
  state,
  onChange,
  initialWay = "people",
}: {
  state: AudienceState;
  onChange: (next: AudienceState) => void;
  initialWay?: AudienceWay;
}) {
  const [way, setWay] = useState<AudienceWay>(initialWay);
  const parsedPaste = parsePastedEmails(state.pastedRaw);

  const toggleExclusion = (key: keyof AudienceExclusions) => {
    onChange({
      ...state,
      exclusions: { ...state.exclusions, [key]: !state.exclusions[key] },
    });
  };

  const ways: Array<{
    id: AudienceWay;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "people", label: "Individual / Users", icon: UserIcon },
    { id: "segments", label: "Segments", icon: Layers },
    { id: "paste", label: "Paste emails", icon: ClipboardList },
  ];

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle>
          <Users className="h-[18px] w-[18px] text-brand-blue" />
          1 · Who gets it
        </CardTitle>
        <CardAction>
          <div
            role="tablist"
            aria-label="Add recipients by"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-muted p-1"
          >
            {ways.map((item) => {
              const Icon = item.icon;
              const active = way === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setWay(item.id)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-[9px] px-2.5 text-xs font-semibold transition-all",
                    active
                      ? "bg-card text-brand-blue shadow-xs"
                      : "text-admin-strong hover:text-admin-ink",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-4">
        {way === "people" && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="send-to">Direct recipient email</Label>
              <Input
                id="send-to"
                type="email"
                placeholder="customer@example.com"
                value={state.directEmail}
                onChange={(e) =>
                  onChange({ ...state, directEmail: e.target.value })
                }
              />
              <p className="text-xs text-muted-foreground">
                Sends immediately via the live single-recipient endpoint. Or
                pick registered users from the dropdown below.
              </p>
            </div>

            <div className="border-t border-admin-line-soft pt-3.5">
              <UsersMultiSelectDropdown
                pickedUsers={state.pickedUsers}
                onChangePicked={(pickedUsers) =>
                  onChange({ ...state, pickedUsers })
                }
              />
            </div>
          </div>
        )}

        {way === "segments" && (
          <div className="space-y-3">
            <SegmentsMultiSelectDropdown
              selectedSegments={state.selectedSegments}
              onChangeSegments={(selectedSegments) =>
                onChange({ ...state, selectedSegments })
              }
            />
          </div>
        )}

        {way === "paste" && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="paste-emails">
                Paste email addresses (one per line, or separated by commas)
              </Label>
              <Textarea
                id="paste-emails"
                rows={5}
                className="font-mono text-xs"
                placeholder={"anna@company.pl\njan@example.com, ops@partner.eu"}
                value={state.pastedRaw}
                onChange={(e) =>
                  onChange({ ...state, pastedRaw: e.target.value })
                }
              />
            </div>

            {state.pastedRaw.trim().length > 0 && (
              <div className="space-y-2">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div className="mls-note mls-note-ok">
                    <Check className="h-4 w-4" />
                    <span>
                      <strong>{parsedPaste.valid.length}</strong> valid unique
                    </span>
                  </div>
                  <div className="mls-note mls-note-warn">
                    <AlertTriangle className="h-4 w-4" />
                    <span>
                      <strong>{parsedPaste.duplicates}</strong> duplicate
                      {parsedPaste.duplicates === 1 ? "" : "s"} merged
                    </span>
                  </div>
                  <div className="mls-note mls-note-danger">
                    <X className="h-4 w-4" />
                    <span>
                      <strong>{parsedPaste.malformed.length}</strong> malformed,
                      skipped
                    </span>
                  </div>
                </div>

                {parsedPaste.malformed.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Malformed:{" "}
                    <span className="font-mono text-danger-fg">
                      {parsedPaste.malformed.slice(0, 6).join(", ")}
                      {parsedPaste.malformed.length > 6
                        ? ` (+${parsedPaste.malformed.length - 6} more)`
                        : ""}
                    </span>
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t border-admin-line-soft pt-3">
          <span className="text-xs font-semibold text-admin-strong">
            Always exclude
          </span>
          {(
            [
              { key: "banned", label: "Banned", disabled: false },
              { key: "unverified", label: "Unverified", disabled: false },
              {
                key: "optedOut",
                label: "Opted out (coming soon)",
                disabled: true,
              },
            ] as const
          ).map((item) => {
            const active = !item.disabled && state.exclusions[item.key];
            return (
              <button
                key={item.key}
                type="button"
                disabled={item.disabled}
                title={
                  item.disabled
                    ? "Marketing unsubscribe tracking is not enabled yet"
                    : undefined
                }
                aria-pressed={active}
                onClick={() => !item.disabled && toggleExclusion(item.key)}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                  active
                    ? "border-brand-blue bg-admin-tint text-brand-blue"
                    : "border-border bg-card text-admin-subtle hover:bg-muted",
                )}
              >
                <Ban className="h-3 w-3" />
                {item.label}
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
