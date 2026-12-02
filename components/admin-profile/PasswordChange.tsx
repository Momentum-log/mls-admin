"use client";

import { useState } from "react";
import Link from "next/link";
import {
  useMyProfile,
  useUpdateMyPassword,
} from "@/hooks/admin-profile/use-admin-profile";
import { checkPassword } from "@/lib/password-policy";
import { formatDate } from "@/utils/format-date";
import { usePermissions } from "@/hooks/use-permissions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Check, Key, ShieldCheck } from "lucide-react";

/**
 * The Security tab of the admin profile drawer.
 *
 * Staff change a password here. The Super Administrator has none — that
 * account holds no password at all, so there is nothing on this screen for
 * them to change and the form would only 400. They get a pointer to the
 * authenticator instead, which is the credential they actually manage.
 *
 * A change is allowed once every 30 days. `forced` is the locked-console case
 * after a reset: the temporary password is the "current" one and the wait does
 * not apply.
 */
export function PasswordChange({ forced = false }: { forced?: boolean }) {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const { isSuperAdmin } = usePermissions();
  const { data: profile } = useMyProfile();
  const { mutate, isPending } = useUpdateMyPassword();

  const rules = checkPassword(newPassword);
  const strong = rules.every((r) => r.met);
  const matches = newPassword === confirmPassword;
  const waitUntil = forced ? null : profile?.nextPasswordChangeAt;
  const canSubmit =
    strong && matches && newPassword !== oldPassword && !waitUntil;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    mutate(
      { oldPassword, newPassword },
      {
        onSuccess: () => {
          setOldPassword("");
          setNewPassword("");
          setConfirmPassword("");
        },
      },
    );
  };

  if (isSuperAdmin) {
    return (
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 items-center text-sm">
          <span className="text-[13px] font-semibold text-foreground/80">
            Two-step
          </span>
          <div>
            <span className="inline-flex items-center gap-1 h-[22px] px-2.5 rounded-full bg-success-bg text-success-fg text-[11px] font-bold">
              <Check className="h-3 w-3" aria-hidden="true" />
              Passwordless &middot; OTP / authenticator
            </span>
          </div>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed">
          This account has no password. You sign in with a one-time code sent to
          your email, an authenticator app, or a backup code.
        </p>

        <Button
          asChild
          variant="outline"
          className="h-10 rounded-xl border-border bg-white text-foreground font-bold hover:bg-muted/50 justify-center gap-2"
        >
          <Link href="/dashboard/security">
            <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
            Open security settings
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={
        forced
          ? "space-y-4 p-5 rounded-2xl bg-white border border-border"
          : "space-y-4"
      }
    >
      <div className="flex items-center gap-2">
        <Key className="h-[18px] w-[18px] text-primary" aria-hidden="true" />
        <h3 className="text-sm font-bold text-foreground">
          {forced ? "Set a New Password" : "Change Password"}
        </h3>
      </div>

      {forced ? (
        <div className="mls-note mls-note-warn">
          You signed in with a temporary password. Enter it below as the current
          password, then choose your own to continue.
        </div>
      ) : waitUntil ? (
        <div className="mls-note mls-note-info">
          Passwords can be changed once every 30 days. You can change yours
          again on {formatDate(waitUntil)}.
        </div>
      ) : null}

      <div className="space-y-1.5">
        <Label
          htmlFor="oldPassword"
          className="text-[13px] font-semibold text-foreground/80"
        >
          Current Password
        </Label>
        <Input
          id="oldPassword"
          type="password"
          autoComplete="current-password"
          value={oldPassword}
          onChange={(e) => setOldPassword(e.target.value)}
          required
          className="h-10 rounded-[10px]"
        />
      </div>

      <div className="space-y-1.5">
        <Label
          htmlFor="newPassword"
          className="text-[13px] font-semibold text-foreground/80"
        >
          New Password
        </Label>
        <Input
          id="newPassword"
          type="password"
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
          className="h-10 rounded-[10px]"
        />
        <ul className="space-y-1 pt-1 text-xs">
          {rules.map((r) => (
            <li
              key={r.label}
              className={
                r.met
                  ? "text-success-fg font-medium"
                  : "text-muted-foreground"
              }
            >
              <Check
                className={`mr-1.5 inline h-3 w-3 ${r.met ? "" : "opacity-30"}`}
                aria-hidden="true"
              />
              {r.label}
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-1.5">
        <Label
          htmlFor="confirmPassword"
          className="text-[13px] font-semibold text-foreground/80"
        >
          Confirm New Password
        </Label>
        <Input
          id="confirmPassword"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          className="h-10 rounded-[10px]"
        />
        {confirmPassword && !matches && (
          <p className="text-xs font-medium text-destructive">
            The passwords do not match.
          </p>
        )}
      </div>

      <Button
        type="submit"
        disabled={isPending || !canSubmit}
        className="w-full h-10 rounded-xl bg-primary text-primary-foreground font-bold hover:bg-primary/90"
      >
        {isPending ? "Updating..." : "Update Password"}
      </Button>
    </form>
  );
}
