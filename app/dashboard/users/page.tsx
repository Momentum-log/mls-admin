"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  useUsers,
  useUpdateUserStatus,
  useVerifyUser,
  useDeleteUser,
} from "@/hooks/users/use-users";
import { useDebounce } from "@/hooks/use-debounce";
import { User } from "@/types/user";
import { formatDate, formatRelativeTime } from "@/utils/format-date";
import CopyButton from "@/components/ui/copy-button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Pager } from "@/components/admin/pager";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  MoreHorizontal,
  ShieldAlert,
  CheckCircle,
  Loader2,
  Eye,
  BadgeCheck,
  AlertCircle,
  Trash2,
  Copy,
  ShieldCheck,
  Users as UsersIcon,
  Search,
  Mail,
  List,
  Flag,
  AlertTriangle,
  Ban,
} from "lucide-react";
import { Can } from "@/components/auth/can";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

/** Confirmation copy per moderation action. */
const CONFIRM_COPY = {
  ban: {
    title: "Ban User",
    description: (name: string) =>
      `Ban ${name}? They lose access immediately. This is reversible — a banned user can be restored from the same menu.`,
    confirmLabel: "Ban",
    destructive: true,
  },
  unban: {
    title: "Restore Access",
    description: (name: string) =>
      `Restore ${name} to active? Their account and ban type are cleared and they can sign in again.`,
    confirmLabel: "Restore",
    destructive: false,
  },
  verify: {
    title: "Manually Verify User",
    description: (name: string) =>
      `Manually verify ${name}'s email? This cannot be undone.`,
    confirmLabel: "Verify",
    destructive: false,
  },
  delete: {
    title: "Delete User",
    description: (name: string) =>
      `Permanently delete ${name}? All their shipments, estimates, and data are lost forever.`,
    confirmLabel: "Delete",
    destructive: true,
  },
} as const;

const STATUS_FILTERS = [
  { value: "ALL", label: "All", icon: List },
  { value: "ACTIVE", label: "Active", icon: CheckCircle },
  { value: "FLAGGED", label: "Flagged", icon: Flag },
  { value: "WARNED", label: "Warned", icon: AlertTriangle },
  { value: "BANNED", label: "Banned", icon: Ban },
] as const;

function getStatusBadgeVariant(
  status: User["status"],
): "success" | "warning" | "danger" | "neutral" {
  switch (status) {
    case "ACTIVE":
      return "success";
    case "FLAGGED":
    case "WARNED":
      return "warning";
    case "BANNED":
      return "danger";
    default:
      return "neutral";
  }
}

function getStatusLabel(status: User["status"]): string {
  switch (status) {
    case "ACTIVE":
      return "Active";
    case "FLAGGED":
      return "Flagged";
    case "WARNED":
      return "Warned";
    case "BANNED":
      return "Banned";
    default:
      return status;
  }
}

/**
 * Users management page with search, status filter chips, pagination,
 * inline verification icons, copy buttons, and moderation dialogs.
 */
export default function UsersPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("ALL");

  const debouncedSearch = useDebounce(search, 500);

  const [limit, setLimit] = useState(20);

  const { data, isLoading } = useUsers({
    page,
    limit,
    search: debouncedSearch,
    status: status === "ALL" ? undefined : status,
  });

  const { mutate: updateStatus } = useUpdateUserStatus();
  const { mutate: verifyUser } = useVerifyUser();
  const { mutate: deleteUser } = useDeleteUser();

  const [confirmAction, setConfirmAction] = useState<{
    type: "ban" | "unban" | "verify" | "delete";
    user: User;
  } | null>(null);

  const handleConfirm = () => {
    if (!confirmAction) return;
    const userId = confirmAction.user.id;

    switch (confirmAction.type) {
      case "ban":
        updateStatus({ userId, data: { status: "BANNED", banType: "FULL" } });
        break;
      case "unban":
        // Clearing banType alongside the status matters — leaving it set
        // would restore the account with a ban type still recorded against it.
        updateStatus({ userId, data: { status: "ACTIVE", banType: "NONE" } });
        break;
      case "verify":
        verifyUser(userId);
        break;
      case "delete":
        deleteUser(userId);
        break;
    }
    setConfirmAction(null);
  };

  /** Navigate to user details using userCode. */
  const navigateToUser = (user: User) => {
    const slug = user.userCode || user.id;
    router.push(`/dashboard/users/${slug}`);
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="mls-eyebrow block">Growth</span>
          <h1 className="flex items-center gap-2.5 text-[26px] leading-[32px] font-bold tracking-[-0.02em] text-admin-ink">
            <UsersIcon className="size-6 text-primary" />
            Users
          </h1>
        </div>
        <Button variant="outline" asChild>
          <Link href="/dashboard/emails?tab=send">
            <Mail className="size-4" />
            Email a group
          </Link>
        </Button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-admin-muted" />
          <Input
            type="search"
            placeholder="Name, email or user code"
            aria-label="Search users"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>

        <div
          role="group"
          aria-label="Status"
          className="flex flex-wrap items-center gap-1.5"
        >
          {STATUS_FILTERS.map(({ value, label, icon: Icon }) => {
            const active = status === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setStatus(value);
                  setPage(1);
                }}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold transition-colors",
                  active
                    ? "border-primary bg-admin-tint text-primary"
                    : "border-border bg-card text-admin-strong hover:bg-muted",
                )}
              >
                <Icon className="size-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Users Table Card */}
      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[240px]">Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>User code</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead>Last login</TableHead>
              <TableHead>Last active</TableHead>
              <TableHead className="w-14 text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="h-40 text-center">
                  <Loader2 className="mx-auto size-6 animate-spin text-primary" />
                </TableCell>
              </TableRow>
            ) : !data?.users.length ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="h-40 text-center text-admin-subtle"
                >
                  No users found.
                </TableCell>
              </TableRow>
            ) : (
              data.users.map((user: User) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <button
                      type="button"
                      onClick={() => navigateToUser(user)}
                      className="text-left font-bold text-primary hover:text-brand-blue-hover hover:underline"
                    >
                      {user.name}
                    </button>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      {user.is_verified ? (
                        <BadgeCheck
                          className="size-4 shrink-0 text-success-fg"
                          aria-label="Verified"
                        />
                      ) : (
                        <AlertCircle
                          className="size-4 shrink-0 text-warning-fg"
                          aria-label="Unverified"
                        />
                      )}
                      <span className="text-sm text-admin-ink">
                        {user.email}
                      </span>
                      <CopyButton text={user.email} tooltipText="Copy email" />
                    </div>
                  </TableCell>
                  <TableCell>
                    {user.userCode ? (
                      <div className="flex items-center gap-1">
                        <span className="font-mono text-[13px] text-admin-strong">
                          {user.userCode}
                        </span>
                        <CopyButton
                          text={user.userCode}
                          tooltipText="Copy user code"
                        />
                      </div>
                    ) : (
                      <span className="text-admin-muted">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusBadgeVariant(user.status)}>
                      {getStatusLabel(user.status)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-admin-subtle">
                    {formatDate(user.createdAt)}
                  </TableCell>
                  <TableCell className="text-sm text-admin-subtle">
                    {user.lastLoginAt
                      ? formatRelativeTime(user.lastLoginAt)
                      : "—"}
                  </TableCell>
                  <TableCell className="text-sm text-admin-subtle">
                    {user.lastActiveAt
                      ? formatRelativeTime(user.lastActiveAt)
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Actions for ${user.name}`}
                        >
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => navigateToUser(user)}>
                          <Eye className="mr-2 size-4" />
                          View details
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() =>
                            navigator.clipboard.writeText(
                              user.userCode || user.id,
                            )
                          }
                        >
                          <Copy className="mr-2 size-4" />
                          Copy user code
                        </DropdownMenuItem>
                        <Can do="user:write">
                          <DropdownMenuSeparator />
                        </Can>
                        <Can do="user:write">
                          <DropdownMenuItem
                            onClick={() =>
                              setConfirmAction({ type: "verify", user })
                            }
                          >
                            <CheckCircle className="mr-2 size-4" />
                            Manual verify
                          </DropdownMenuItem>
                        </Can>
                        {/* Banning is reversible — a banned user gets a restore action. */}
                        <Can do="user:write">
                          {user.status === "BANNED" ? (
                            <DropdownMenuItem
                              className="text-success-fg focus:text-success-fg"
                              onClick={() =>
                                setConfirmAction({ type: "unban", user })
                              }
                            >
                              <ShieldCheck className="mr-2 size-4" />
                              Restore access
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              className="text-warning-fg focus:text-warning-fg"
                              onClick={() =>
                                setConfirmAction({ type: "ban", user })
                              }
                            >
                              <ShieldAlert className="mr-2 size-4" />
                              Ban user
                            </DropdownMenuItem>
                          )}
                        </Can>
                        <Can do="user:write">
                          <DropdownMenuItem
                            className="text-danger-fg focus:text-danger-fg"
                            onClick={() =>
                              setConfirmAction({ type: "delete", user })
                            }
                          >
                            <Trash2 className="mr-2 size-4" />
                            Delete user
                          </DropdownMenuItem>
                        </Can>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <Pager
          page={page}
          pagination={data?.pagination}
          onPageChange={setPage}
          isLoading={isLoading}
          pageSize={limit}
          onPageSizeChange={(val) => {
            setLimit(val);
            setPage(1);
          }}
          pageSizeOptions={[10, 20, 30, 50]}
        />
      </Card>

      {confirmAction && (
        <ConfirmDialog
          open={!!confirmAction}
          onOpenChange={(open) => {
            if (!open) setConfirmAction(null);
          }}
          title={CONFIRM_COPY[confirmAction.type].title}
          description={CONFIRM_COPY[confirmAction.type].description(
            confirmAction.user.name,
          )}
          confirmLabel={CONFIRM_COPY[confirmAction.type].confirmLabel}
          destructive={CONFIRM_COPY[confirmAction.type].destructive}
          onConfirm={handleConfirm}
        />
      )}
    </div>
  );
}
