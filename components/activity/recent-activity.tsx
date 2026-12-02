"use client";

import { useState } from "react";
import { useActivityLogs } from "@/hooks/admin/use-activity-logs";
import { useCan } from "@/components/auth/can";
import { formatDateTime } from "@/utils/format-date";
import { Pager } from "@/components/admin/pager";
import { Badge } from "@/components/ui/badge";
import {
  ActivityDetails,
  formatAction,
  getActionBadgeVariant,
} from "./activity-details";
import { History, Info, Loader2 } from "lucide-react";

/**
 * What one staff member has done, newest first. Reading the log needs
 * `staff:read`, the same as the staff page itself.
 */
export function RecentActivity({ adminId }: { adminId: string }) {
  const [page, setPage] = useState(1);
  const { can } = useCan();
  const allowed = can("staff:read");
  const { data, isLoading, isFetching } = useActivityLogs(
    { adminId, page, limit: 15 },
    allowed,
  );
  const entries = data?.data ?? [];

  if (!allowed) {
    return (
      <div className="mls-note mls-note-info">
        <Info />
        <span>Requires staff:read permission to view activity history.</span>
      </div>
    );
  }
  if (isLoading) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="size-6 animate-spin text-brand-blue" />
      </div>
    );
  }
  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-admin-line bg-card py-10 text-admin-muted">
        <History className="size-8 opacity-30" />
        <p className="text-sm font-medium text-admin-strong">
          No recorded activity.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-admin-line bg-card">
      <ol className="divide-y divide-admin-line-soft">
        {entries.map((entry) => (
          <li key={entry.id} className="space-y-1.5 px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={getActionBadgeVariant(entry.action)}>
                  {formatAction(entry.action)}
                </Badge>
                {entry.resource && (
                  <span className="font-mono text-xs text-admin-muted">
                    {entry.resource}
                  </span>
                )}
              </div>
              <span className="text-xs whitespace-nowrap text-admin-muted">
                {formatDateTime(entry.timestamp)}
              </span>
            </div>
            <div>
              <ActivityDetails details={entry.details} />
            </div>
          </li>
        ))}
      </ol>
      <Pager
        page={page}
        pagination={data?.pagination}
        onPageChange={setPage}
        isLoading={isFetching}
      />
    </div>
  );
}
