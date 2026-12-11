"use client";

import { useState } from "react";
import { useActivityLogs } from "@/hooks/admin/use-activity-logs";
import { useStaff } from "@/hooks/staff/use-staff";
import { useDebounce } from "@/hooks/use-debounce";
import { formatDateTime } from "@/utils/format-date";
import { Pager } from "@/components/admin/pager";
import {
  ActivityDetails,
  formatAction,
  getActionBadgeVariant,
} from "@/components/activity/activity-details";
import { Badge } from "@/components/ui/badge";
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
import { Activity, History, Loader2, Search } from "lucide-react";

/**
 * Everything staff and customers did that the server audits: sign-ins,
 * settings changes, approvals, deletions. Read-only.
 */
export default function ActivityLogsPage() {
  const [actorType, setActorType] = useState("ALL");
  const [adminId, setAdminId] = useState("ALL");
  const [action, setAction] = useState("");
  const debouncedAction = useDebounce(action, 400);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(30);

  const { data: staff = [] } = useStaff();
  const { data, isLoading, isFetching } = useActivityLogs({
    actorType: actorType === "ALL" ? undefined : actorType,
    adminId: adminId === "ALL" ? undefined : adminId,
    action: debouncedAction.trim().toUpperCase().replaceAll(" ", "_"),
    page,
    limit,
  });
  const entries = data?.data ?? [];

  const resetPage = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[13px] leading-[18px] font-medium text-admin-muted">
            System
          </span>
          <h1 className="mt-0.5 flex items-center gap-2.5 text-[26px] leading-8 font-bold tracking-[-0.02em] text-admin-ink">
            <Activity className="size-[22px] text-brand-blue" />
            Activity log
          </h1>
          <p className="mt-1 text-sm text-admin-muted">
            Every audited staff and customer action, newest first. Read-only.
          </p>
        </div>
      </div>

      <section
        aria-label="Activity"
        className="overflow-hidden rounded-2xl border border-admin-line bg-card"
      >
        <div className="flex flex-wrap items-center gap-2.5 border-b border-admin-line-soft px-[18px] py-3.5">
          <label className="mls-field flex h-10 min-w-[220px] flex-[1_1_260px] items-center gap-2 rounded-xl px-3">
            <Search className="size-4 shrink-0 text-admin-muted" />
            <input
              type="search"
              placeholder="Action, e.g. approve refund"
              aria-label="Search activity action"
              value={action}
              onChange={(e) => resetPage(setAction)(e.target.value)}
              className="min-w-0 flex-1 border-0 bg-transparent text-sm font-medium text-foreground outline-none placeholder:text-admin-muted"
            />
          </label>

          <Select value={actorType} onValueChange={resetPage(setActorType)}>
            <SelectTrigger
              aria-label="Actor type"
              className="mls-field h-10 w-[190px] rounded-[10px]"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Staff and customers</SelectItem>
              <SelectItem value="ADMIN">Staff only</SelectItem>
              <SelectItem value="USER">Customers only</SelectItem>
            </SelectContent>
          </Select>

          <Select value={adminId} onValueChange={resetPage(setAdminId)}>
            <SelectTrigger
              aria-label="Staff member"
              className="mls-field h-10 w-[210px] rounded-[10px]"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Any staff member</SelectItem>
              {staff.map((member) => (
                <SelectItem key={member.id} value={member.id}>
                  {member.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-admin-line bg-background hover:bg-background">
                <TableHead className="w-[175px] text-[11px] font-semibold tracking-[0.06em] uppercase text-admin-subtle">
                  When
                </TableHead>
                <TableHead className="text-[11px] font-semibold tracking-[0.06em] uppercase text-admin-subtle">
                  Who
                </TableHead>
                <TableHead className="text-[11px] font-semibold tracking-[0.06em] uppercase text-admin-subtle">
                  Action
                </TableHead>
                <TableHead className="text-[11px] font-semibold tracking-[0.06em] uppercase text-admin-subtle">
                  Details
                </TableHead>
                <TableHead className="text-[11px] font-semibold tracking-[0.06em] uppercase text-admin-subtle">
                  IP
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-56 text-center">
                    <Loader2 className="mx-auto size-7 animate-spin text-brand-blue" />
                  </TableCell>
                </TableRow>
              ) : entries.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-56 text-center">
                    <div className="flex flex-col items-center gap-2 text-admin-muted">
                      <History className="size-9 opacity-25" />
                      <p className="text-sm font-semibold text-admin-strong">
                        Nothing recorded for these filters.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                entries.map((entry) => (
                  <TableRow
                    key={entry.id}
                    className="border-b border-admin-line-soft align-top transition-colors hover:bg-admin-tint/40"
                  >
                    <TableCell className="text-sm whitespace-nowrap text-admin-muted">
                      {formatDateTime(entry.timestamp)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {entry.admin ? (
                        <>
                          <span className="font-semibold text-admin-ink">
                            {entry.admin.name}
                          </span>
                          <span className="block text-xs text-admin-muted">
                            {entry.admin.email}
                          </span>
                        </>
                      ) : (
                        <Badge variant="neutral">
                          {entry.actorType === "USER"
                            ? "Customer"
                            : entry.actorType}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      <Badge variant={getActionBadgeVariant(entry.action)}>
                        {formatAction(entry.action)}
                      </Badge>
                      {entry.resource && (
                        <span className="mt-1 block font-mono text-xs text-admin-muted">
                          {entry.resource}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <ActivityDetails details={entry.details} />
                    </TableCell>
                    <TableCell className="font-mono text-xs whitespace-nowrap text-admin-muted">
                      {entry.ipAddress ?? "—"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <Pager
          page={page}
          pagination={data?.pagination}
          onPageChange={setPage}
          isLoading={isFetching}
          pageSize={limit}
          onPageSizeChange={(nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          }}
          pageSizeOptions={[15, 30, 50]}
        />
      </section>
    </div>
  );
}
