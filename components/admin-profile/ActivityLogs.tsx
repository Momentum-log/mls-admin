"use client";

import { useState } from "react";
import Link from "next/link";
import { useMyActivityLogs } from "@/hooks/admin-profile/use-admin-profile";
import { usePermissions } from "@/hooks/use-permissions";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { ActivityLog } from "@/types/profile";
import { Activity, ChevronDown, ChevronUp } from "lucide-react";

/** Older log rows carry `createdAt`/`path` instead of `timestamp`/`resource`. */
type LegacyActivityLog = ActivityLog & { createdAt?: string; path?: string };

function ActivityLogItem({ log }: { log: LegacyActivityLog }) {
  const [showDetails, setShowDetails] = useState(false);

  // Safely parse details if it's a string, otherwise use directly if it's an object
  let parsedDetails = log.details;
  if (typeof log.details === "string") {
    try {
      parsedDetails = JSON.parse(log.details);
    } catch {
      parsedDetails = log.details;
    }
  }

  const hasDetails =
    !!parsedDetails &&
    (typeof parsedDetails === "object"
      ? Object.keys(parsedDetails).length > 0
      : true);

  const timestampStr = log.timestamp || log.createdAt;
  const isValidDate = timestampStr && !isNaN(new Date(timestampStr).getTime());

  return (
    <li className="grid grid-cols-[auto_1fr] gap-x-4 items-start text-sm py-2 border-b border-border/50 last:border-b-0">
      <span className="text-xs font-mono font-semibold text-muted-foreground pt-0.5 tabular-nums whitespace-nowrap">
        {isValidDate ? format(new Date(timestampStr), "MMM d, HH:mm") : "—"}
      </span>
      <div className="min-w-0 flex flex-col gap-1">
        <span className="text-sm font-medium text-foreground break-words">
          {log.action || `Accessed ${log.resource || log.path}`}
        </span>
        {isValidDate && (
          <span className="text-[11px] text-muted-foreground">
            {format(new Date(timestampStr), "EEEE, MMMM d, yyyy · h:mm:ss a")}
          </span>
        )}

        {hasDetails && (
          <div className="mt-0.5">
            <button
              type="button"
              onClick={() => setShowDetails(!showDetails)}
              className="text-xs font-semibold text-muted-foreground inline-flex items-center hover:text-primary transition-colors"
            >
              {showDetails ? (
                <>
                  <ChevronUp className="h-3 w-3 mr-1" aria-hidden="true" />
                  Hide details
                </>
              ) : (
                <>
                  <ChevronDown className="h-3 w-3 mr-1" aria-hidden="true" />
                  View details
                </>
              )}
            </button>
            {showDetails && (
              <div className="mt-1.5 text-xs bg-muted/40 p-2.5 rounded-lg border border-border text-muted-foreground overflow-x-auto">
                <pre className="font-mono m-0 whitespace-pre-wrap">
                  {typeof parsedDetails === "object"
                    ? JSON.stringify(parsedDetails, null, 2)
                    : String(parsedDetails)}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

export function ActivityLogs() {
  const [page, setPage] = useState(1);
  const [accumulatedLogs, setAccumulatedLogs] = useState<ActivityLog[]>([]);
  const { hasPermission } = usePermissions();

  const { data, isLoading, isFetching } = useMyActivityLogs({
    page,
    limit: 10,
  });

  // Append each newly loaded page. Adjusted during render rather than in an
  // effect, so the list never paints a frame without the page it just got.
  const [appendedData, setAppendedData] = useState(data);
  if (data !== appendedData) {
    setAppendedData(data);
    if (data?.logs) {
      const logs = data.logs;
      setAccumulatedLogs((prev) => (page === 1 ? logs : [...prev, ...logs]));
    }
  }

  if (isLoading && page === 1) {
    return (
      <div className="text-sm text-muted-foreground py-6 text-center">
        Loading activities...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {accumulatedLogs.length === 0 ? (
        <div className="p-4 rounded-xl bg-muted/30 border border-border text-center text-sm text-muted-foreground">
          No recent activity found.
        </div>
      ) : (
        <ul className="list-none m-0 p-0 flex flex-col">
          {accumulatedLogs.map((log, index) => (
            <ActivityLogItem key={`${log.id}-${index}`} log={log} />
          ))}
        </ul>
      )}

      {data?.pagination &&
        data.pagination.page < data.pagination.totalPages && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => p + 1)}
            disabled={isFetching}
            className="w-full h-9 rounded-xl border-border bg-white text-foreground font-semibold hover:bg-muted/50"
          >
            {isFetching ? "Loading..." : "Load more activity"}
          </Button>
        )}

      {hasPermission("staff:read") && (
        <Link
          href="/dashboard/activity-logs"
          className="inline-flex items-center justify-start gap-2 h-10 px-3 rounded-xl text-sm font-bold text-foreground/80 hover:bg-muted/70 hover:text-foreground transition-colors"
        >
          <Activity className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          See all in Activity log
        </Link>
      )}
    </div>
  );
}
