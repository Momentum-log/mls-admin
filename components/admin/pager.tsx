"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Pagination } from "@/types/api";

interface PagerProps {
  page: number;
  pagination?: Pagination;
  onPageChange: (page: number) => void;
  isLoading?: boolean;
  /** Optional page-size selector support. */
  pageSize?: number;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  className?: string;
}

function buildPageWindow(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

/**
 * Paginated table footer matching `admin.css` `.pager`. Reads the normalised
 * pagination from `envelope.ts`, so offset- and page-style endpoints look
 * the same here.
 */
export function Pager({
  page,
  pagination,
  onPageChange,
  isLoading,
  pageSize,
  onPageSizeChange,
  pageSizeOptions = [20, 50, 100],
  className,
}: PagerProps) {
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);
  const total = pagination?.total ?? 0;
  const pageWindow = buildPageWindow(page, totalPages);

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-t border-admin-line-soft px-4 py-2.5 text-[13px] leading-[18px] font-medium text-admin-subtle",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="tabular-nums">
          Page <strong className="font-bold text-admin-ink">{page}</strong> of{" "}
          <strong className="font-bold text-admin-ink">{totalPages}</strong> ({total} total)
        </span>
        {pageSize !== undefined && onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>Rows</span>
            <select
              value={pageSize}
              disabled={isLoading}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="h-8 rounded-lg border border-border bg-card px-2 text-[13px] font-semibold text-admin-ink outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1 || isLoading}
          className="inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-lg border border-border bg-card px-2 text-[13px] font-bold text-admin-strong transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-45"
        >
          <ChevronLeft className="size-3.5" />
          <span>Prev</span>
        </button>

        {pageWindow.map((item, idx) =>
          item === "ellipsis" ? (
            <span key={`e-${idx}`} className="px-1 text-muted-foreground select-none">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              disabled={isLoading}
              aria-current={item === page ? "page" : undefined}
              className={cn(
                "inline-flex h-8 min-w-8 items-center justify-center rounded-lg border px-1.5 text-[13px] font-bold tabular-nums transition-colors disabled:pointer-events-none disabled:opacity-45",
                item === page
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-admin-strong hover:bg-muted",
              )}
            >
              {item}
            </button>
          ),
        )}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages || isLoading}
          className="inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-lg border border-border bg-card px-2 text-[13px] font-bold text-admin-strong transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-45"
        >
          <span>Next</span>
          <ChevronRight className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
