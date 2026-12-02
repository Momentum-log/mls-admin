"use client";

import { Badge } from "@/components/ui/badge";
import CopyButton from "@/components/ui/copy-button";
import { User } from "@/types/user";
import { BadgeCheck, AlertCircle, Hash, Mail } from "lucide-react";

type SemanticBadgeVariant = "success" | "warning" | "danger" | "neutral";

/**
 * Maps a user account status to its semantic Badge tone.
 */
function getUserStatusVariant(status: string): SemanticBadgeVariant {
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

function getUserStatusLabel(status: string): string {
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Props for the UserInfoHeader component.
 */
interface UserInfoHeaderProps {
  /** The user object to display. */
  user: User;
}

/**
 * A compact, single-row user info header for "See All" sub-pages.
 * Displays the user's initials, name, email (with verification icon),
 * userCode, and semantic status badge.
 */
export default function UserInfoHeader({ user }: UserInfoHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--a-radius)] border border-border bg-card px-[18px] py-3.5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-extrabold text-primary-foreground"
          >
            {getInitials(user.name)}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[15px] font-bold text-admin-ink">
              {user.name}
            </span>
            <Badge variant={getUserStatusVariant(user.status)}>
              {getUserStatusLabel(user.status)}
            </Badge>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-sm text-admin-strong">
          <Mail className="size-3.5 text-admin-muted" />
          <span>{user.email}</span>
          {user.is_verified ? (
            <BadgeCheck
              className="size-4 shrink-0 text-success-fg"
              aria-label="Email verified"
            />
          ) : (
            <AlertCircle
              className="size-4 shrink-0 text-warning-fg"
              aria-label="Email unverified"
            />
          )}
          <CopyButton text={user.email} tooltipText="Copy email" />
        </div>

        {user.userCode && (
          <div className="flex items-center gap-1.5 text-sm">
            <Hash className="size-3.5 text-admin-muted" />
            <span className="font-mono text-[13px] text-admin-subtle">
              {user.userCode}
            </span>
            <CopyButton text={user.userCode} tooltipText="Copy user code" />
          </div>
        )}
      </div>
    </div>
  );
}
