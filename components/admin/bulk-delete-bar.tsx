"use client";

import { Button } from "@/components/ui/button";
import { Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface BulkDeleteBarProps {
  selectedCount: number;
  resourceName: string;
  onDelete: () => void;
  onClear: () => void;
  /** Render inline inside the page flow (e.g. above a table) instead of floating. */
  inline?: boolean;
  className?: string;
}

export function BulkDeleteBar({
  selectedCount,
  resourceName,
  onDelete,
  onClear,
  inline = false,
  className,
}: BulkDeleteBarProps) {
  if (selectedCount === 0) return null;

  if (inline) {
    return (
      <div
        role="region"
        aria-label="Bulk actions"
        className={cn(
          "flex flex-wrap items-center gap-3 rounded-xl bg-admin-ink px-3.5 py-2.5 text-sm font-semibold text-primary-foreground",
          className,
        )}
      >
        <span className="tabular-nums">
          {selectedCount} {resourceName.toLowerCase()} selected
        </span>
        <span className="flex-1" />
        <Button variant="destructive" size="sm" onClick={onDelete}>
          <Trash2 className="size-3.5" />
          Delete {selectedCount}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
          onClick={onClear}
        >
          <X className="size-3.5" />
          Clear
        </Button>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Bulk actions"
      className={cn(
        "fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-4 rounded-xl border border-admin-ink/20 bg-admin-ink px-5 py-2.5 text-primary-foreground shadow-lg animate-in slide-in-from-bottom-4",
        className,
      )}
    >
      <div className="flex items-center gap-2 font-semibold">
        <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-primary-foreground tabular-nums">
          {selectedCount}
        </span>
        <span className="text-sm">{resourceName} selected</span>
      </div>

      <div className="h-4 w-px bg-primary-foreground/20" />

      <div className="flex items-center gap-2">
        <Button variant="destructive" size="sm" onClick={onDelete}>
          <Trash2 className="size-3.5" />
          Delete
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
          onClick={onClear}
        >
          <X className="size-3.5" />
          Clear
        </Button>
      </div>
    </div>
  );
}
