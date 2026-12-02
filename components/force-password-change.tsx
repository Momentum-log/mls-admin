"use client";

import { KeyRound, Loader2, LogOut } from "lucide-react";
import { PasswordChange } from "@/components/admin-profile/PasswordChange";
import { Button } from "@/components/ui/button";
import { useMyProfile } from "@/hooks/admin-profile/use-admin-profile";
import { useLogout } from "@/hooks/auth/use-auth";

/**
 * Locks the dashboard behind a password change while a temporary password is
 * in use.
 *
 * The server refuses every other route in that state (403
 * `PASSWORD_CHANGE_REQUIRED`), so rendering the console would only show
 * failures. Once the new password is saved the profile refetches and the
 * console appears.
 */
export function ForcePasswordChange({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: profile, isLoading } = useMyProfile();
  const { mutate: logout } = useLogout();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!profile?.mustChangePassword) return <>{children}</>;

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-[480px] space-y-4">
        <div className="flex items-center gap-3 px-1">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-[14px] bg-warning-bg text-warning-fg shrink-0">
            <KeyRound className="h-[22px] w-[22px]" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-admin-ink">
              Password update required
            </h1>
            <p className="text-xs text-muted-foreground">
              Choose a new password before continuing to the console.
            </p>
          </div>
        </div>

        <PasswordChange forced />

        <Button
          variant="ghost"
          className="w-full text-admin-subtle hover:text-admin-ink"
          onClick={() => logout(undefined)}
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Sign out
        </Button>
      </div>
    </div>
  );
}
