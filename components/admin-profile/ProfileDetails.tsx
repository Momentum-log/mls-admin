"use client";

import { useMe } from "@/hooks/auth/use-auth";
import { Shield } from "lucide-react";

export function ProfileDetails() {
  const { data: user } = useMe();

  if (!user) return null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] leading-[18px] font-semibold text-foreground/80">
          Full name
        </span>
        <div className="flex items-center h-10 px-3 rounded-[10px] border border-border bg-muted/30 text-sm font-medium text-foreground">
          {user.name}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] leading-[18px] font-semibold text-foreground/80">
          Email
        </span>
        <div className="flex items-center h-10 px-3 rounded-[10px] border border-border bg-muted/30 text-sm font-medium text-muted-foreground">
          {user.email}
        </div>
        <span className="text-xs text-muted-foreground">
          Ask a Super Administrator to change it.
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] leading-[18px] font-semibold text-foreground/80">
          Role
        </span>
        <div className="flex items-center gap-2 h-10 px-3 rounded-[10px] border border-border bg-muted/30">
          <span className="inline-flex items-center gap-1 h-[22px] px-2 rounded-full bg-info-bg text-info-fg text-[11px] font-bold">
            <Shield className="h-3 w-3" aria-hidden="true" />
            {user.role}
          </span>
        </div>
      </div>
    </div>
  );
}
