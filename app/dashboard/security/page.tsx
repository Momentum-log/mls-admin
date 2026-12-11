"use client";

import { useState } from "react";
import QRCode from "react-qr-code";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Download,
  Info,
  KeyRound,
  Loader2,
  LogOut,
  Monitor,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  Smartphone,
} from "lucide-react";
import {
  useConfirmTotpSetup,
  useDisableTotp,
  useRegenerateBackupCodes,
  useStartTotpSetup,
  useTotpStatus,
} from "@/hooks/auth/use-totp";
import { useLogout } from "@/hooks/auth/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import CopyButton from "@/components/ui/copy-button";
import type { TotpSetupResponse } from "@/types/auth";

/** Codes below this leave too little room for another lost phone. */
const LOW_BACKUP_CODE_THRESHOLD = 3;

/**
 * Super Admin security settings.
 *
 * Covers the authenticator app, which is the sign-in path that does not depend
 * on email — if the mail provider is down and nobody has enrolled one, there is
 * no remote way into the account. Enrollment happens here, while signed in, so
 * the first sign-in on a new environment is always the emailed code.
 */
export default function SecurityPage() {
  const { isSuperAdmin, isLoading: isRoleLoading } = usePermissions();
  const { data: status, isLoading: isStatusLoading } =
    useTotpStatus(isSuperAdmin);

  const { mutate: startSetup, isPending: isStarting } = useStartTotpSetup();
  const { mutate: confirmSetup, isPending: isConfirming } =
    useConfirmTotpSetup();
  const { mutate: disable, isPending: isDisabling } = useDisableTotp();
  const { mutate: regenerate, isPending: isRegenerating } =
    useRegenerateBackupCodes();
  const { mutate: logout, isPending: isLoggingOut } = useLogout();

  const [setup, setSetup] = useState<TotpSetupResponse>();
  const [confirmCode, setConfirmCode] = useState("");
  const [manageCode, setManageCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>();
  const [isDisableOpen, setIsDisableOpen] = useState(false);
  const [isRegenerateOpen, setIsRegenerateOpen] = useState(false);
  const [isLogoutAllOpen, setIsLogoutAllOpen] = useState(false);

  /** Clears every code field once an action has consumed one. */
  function resetCodeInputs() {
    setConfirmCode("");
    setManageCode("");
  }

  function handleDownloadBackupCodes() {
    if (!backupCodes?.length) return;
    const content = [
      "Momentum Admin Console — Backup Codes",
      "Each code can be used once.",
      "",
      ...backupCodes,
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "momentum-admin-backup-codes.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  if (isRoleLoading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-brand-blue" />
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center p-6 text-center">
        <div className="mb-5 flex size-14 items-center justify-center rounded-2xl bg-danger-bg text-danger-fg">
          <AlertCircle className="size-7" />
        </div>
        <h1 className="text-2xl font-bold text-admin-ink">Access denied</h1>
        <p className="mt-2 max-w-md text-sm text-admin-muted">
          Only the Super Administrator is authorized to access the system
          security settings.
        </p>
      </div>
    );
  }

  const enrolled = status?.enrolled ?? false;
  const remaining = status?.remainingBackupCodes ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[13px] leading-[18px] font-medium text-admin-muted">
            System
          </span>
          <h1 className="mt-0.5 flex items-center gap-2.5 text-[26px] leading-8 font-bold tracking-[-0.02em] text-admin-ink">
            <ShieldCheck className="size-[22px] text-brand-blue" />
            Security
          </h1>
          <p className="mt-1 text-sm text-admin-muted">
            Manage your authenticator app, backup codes, and active sessions.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5">
        {/* Authenticator */}
        <section
          aria-labelledby="authenticator-heading"
          className="overflow-hidden rounded-2xl border border-admin-line bg-card"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-admin-line-soft px-[18px] py-3.5">
            <div className="flex items-center gap-2">
              <Smartphone className="size-[18px] text-brand-blue" />
              <h2
                id="authenticator-heading"
                className="text-base font-bold text-admin-ink"
              >
                Authenticator app
              </h2>
            </div>
            {!isStatusLoading && (
              <StatusBadge
                kind="flow"
                status={setup ? "PENDING" : enrolled ? "ENABLED" : "DISABLED"}
                label={
                  setup ? "Setting up" : enrolled ? "Enabled" : "Not enrolled"
                }
                tone={setup ? "warning" : enrolled ? "success" : "warning"}
              />
            )}
          </div>

          <div className="space-y-5 p-[18px]">
            {isStatusLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="size-6 animate-spin text-brand-blue" />
              </div>
            ) : setup ? (
              /* --- Enrollment in progress --- */
              <div className="flex flex-col gap-6 md:flex-row md:items-start">
                <div className="flex shrink-0 flex-col items-center gap-2">
                  <div
                    role="img"
                    aria-label="QR code to scan with your authenticator app"
                    className="rounded-xl border border-admin-line bg-card p-3.5"
                  >
                    <QRCode value={setup.otpauthUri} size={168} />
                  </div>
                </div>

                <div className="min-w-0 flex-1 space-y-4">
                  <ol className="list-decimal space-y-1 pl-5 text-sm leading-relaxed text-admin-strong">
                    <li>
                      Open Google Authenticator, 1Password, Authy, or any TOTP
                      app.
                    </li>
                    <li>Scan the QR code, or enter the setup key below.</li>
                    <li>Type the 6-digit code it shows to finish setup.</li>
                  </ol>

                  <div className="space-y-1.5">
                    <span className="text-[13px] font-semibold text-admin-strong">
                      Manual setup key
                    </span>
                    <div className="flex items-center gap-2 rounded-xl border border-admin-line bg-background px-3 py-2">
                      <code className="flex-1 font-mono text-[13px] break-all text-admin-ink">
                        {setup.secret}
                      </code>
                      <CopyButton
                        text={setup.secret}
                        tooltipText="Copy setup key"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="confirmCode"
                      className="block text-[13px] font-semibold text-admin-strong"
                    >
                      6-digit code
                    </label>
                    <Input
                      id="confirmCode"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="000000"
                      maxLength={6}
                      className="mls-field h-10 w-[200px] rounded-[10px] text-center font-mono text-base tracking-[0.35em]"
                      value={confirmCode}
                      onChange={(e) =>
                        setConfirmCode(
                          e.target.value.replace(/\D/g, "").slice(0, 6),
                        )
                      }
                      disabled={isConfirming}
                    />
                    {/* Nothing is enrolled until this succeeds — an abandoned
                        setup never becomes a usable second factor. */}
                    <p className="text-xs text-admin-muted">
                      The authenticator is not active until this code is
                      accepted.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <Button
                      disabled={confirmCode.length < 6 || isConfirming}
                      onClick={() =>
                        confirmSetup(confirmCode, {
                          onSuccess: (data) => {
                            setBackupCodes(data.backupCodes);
                            setSetup(undefined);
                            resetCodeInputs();
                          },
                        })
                      }
                    >
                      {isConfirming ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Check className="size-4" />
                      )}
                      Confirm &amp; enable
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setSetup(undefined);
                        resetCodeInputs();
                      }}
                      disabled={isConfirming}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </div>
            ) : enrolled ? (
              /* --- Enrolled: manage --- */
              <div className="space-y-5">
                <div className="mls-note mls-note-ok">
                  <ShieldCheck />
                  <span>
                    <strong>Authenticator is active.</strong> You can sign in
                    with it even while email is unavailable.
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-admin-line bg-background px-4 py-3">
                  <div className="flex items-center gap-3">
                    <KeyRound className="size-[18px] shrink-0 text-admin-subtle" />
                    <div>
                      <p className="text-sm font-semibold text-admin-ink">
                        Backup codes
                      </p>
                      <p className="text-xs text-admin-muted">
                        {remaining} unused code{remaining === 1 ? "" : "s"}{" "}
                        remaining.
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={
                      remaining <= LOW_BACKUP_CODE_THRESHOLD
                        ? "warning"
                        : "neutral"
                    }
                  >
                    {remaining <= LOW_BACKUP_CODE_THRESHOLD
                      ? `Low (${remaining} left)`
                      : `${remaining} available`}
                  </Badge>
                </div>

                {remaining <= LOW_BACKUP_CODE_THRESHOLD && (
                  <div className="mls-note mls-note-warn">
                    <AlertTriangle />
                    <span>
                      You are running low on backup codes. Enter a current
                      authenticator code below to generate a fresh set.
                    </span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="manageCode"
                    className="block text-[13px] font-semibold text-admin-strong"
                  >
                    Current authenticator code
                  </label>
                  <Input
                    id="manageCode"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="000000"
                    maxLength={6}
                    className="mls-field h-10 w-[200px] rounded-[10px] text-center font-mono text-base tracking-[0.35em]"
                    value={manageCode}
                    onChange={(e) =>
                      setManageCode(
                        e.target.value.replace(/\D/g, "").slice(0, 6),
                      )
                    }
                    disabled={isRegenerating || isDisabling}
                  />
                  {/* Both actions below require it, so a stolen session alone
                      cannot strip or replace the second factor. */}
                  <p className="text-xs text-admin-muted">
                    Required to regenerate backup codes or remove the
                    authenticator.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    variant="outline"
                    disabled={manageCode.length < 6 || isRegenerating}
                    onClick={() => setIsRegenerateOpen(true)}
                  >
                    {isRegenerating ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <RefreshCw className="size-4" />
                    )}
                    Regenerate backup codes
                  </Button>
                  <Button
                    variant="destructive-outline"
                    disabled={manageCode.length < 6 || isDisabling}
                    onClick={() => setIsDisableOpen(true)}
                  >
                    {isDisabling ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <ShieldOff className="size-4" />
                    )}
                    Remove authenticator
                  </Button>
                </div>
              </div>
            ) : (
              /* --- Not enrolled --- */
              <div className="space-y-4">
                <div className="mls-note mls-note-warn">
                  <AlertTriangle />
                  <span>
                    <strong>Enrol an authenticator before you need it.</strong>{" "}
                    Without one, the emailed code is the only way into this
                    account. If mail delivery fails, there is no remote way back
                    in.
                  </span>
                </div>

                <Button
                  disabled={isStarting}
                  onClick={() =>
                    startSetup(undefined, {
                      onSuccess: (data) => {
                        setSetup(data);
                        resetCodeInputs();
                      },
                    })
                  }
                >
                  {isStarting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Smartphone className="size-4" />
                  )}
                  Set up authenticator
                </Button>
              </div>
            )}
          </div>
        </section>

        {/* Sessions */}
        <section
          aria-labelledby="sessions-heading"
          className="overflow-hidden rounded-2xl border border-admin-line bg-card"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-admin-line-soft px-[18px] py-3.5">
            <div className="flex items-center gap-2">
              <Monitor className="size-[18px] text-brand-blue" />
              <h2
                id="sessions-heading"
                className="text-base font-bold text-admin-ink"
              >
                Sessions
              </h2>
            </div>
            <Button
              variant="destructive-outline"
              size="sm"
              disabled={isLoggingOut}
              onClick={() => setIsLogoutAllOpen(true)}
            >
              {isLoggingOut ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <LogOut className="size-3.5" />
              )}
              Sign out everywhere
            </Button>
          </div>

          <div className="space-y-4 p-[18px]">
            <div className="mls-note mls-note-info">
              <Info />
              <div className="space-y-1">
                <p className="font-semibold">
                  One active session per admin, ending after an hour of
                  inactivity.
                </p>
                <ul className="list-disc space-y-1 pl-4 font-normal">
                  <li>
                    Signing in anywhere ends every other session for this
                    account immediately.
                  </li>
                  <li>
                    The displaced device is told it was signed out because the
                    account signed in elsewhere.
                  </li>
                  <li>
                    A session ends after an hour with no activity — not an hour
                    after signing in.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Backup codes — the only time they are ever shown. */}
      <Dialog
        open={Boolean(backupCodes)}
        onOpenChange={(open) => {
          if (!open) setBackupCodes(undefined);
        }}
      >
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-admin-ink">
              <KeyRound className="size-5 text-brand-blue" />
              Save your backup codes
            </DialogTitle>
            <DialogDescription className="text-admin-muted">
              Only their hashes are stored, so this is the one and only time
              they can be shown. Keep them somewhere you can reach without this
              account.
            </DialogDescription>
          </DialogHeader>

          <div className="mls-note mls-note-warn">
            <AlertTriangle />
            <span>
              <strong>Shown once.</strong> Each code works one time.
              Regenerating a set invalidates every code in the previous one.
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 py-1">
            {backupCodes?.map((code) => (
              <code
                key={code}
                className="rounded-lg bg-muted px-3 py-2 text-center font-mono text-[13px] font-semibold tracking-wide text-admin-ink"
              >
                {code}
              </code>
            ))}
          </div>

          <DialogFooter className="flex-wrap items-center gap-2 sm:justify-between">
            <div className="flex items-center gap-2">
              <CopyButton
                text={backupCodes?.join("\n") ?? ""}
                tooltipText="Copy all codes"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDownloadBackupCodes}
              >
                <Download className="size-3.5" />
                Download .txt
              </Button>
            </div>
            <Button onClick={() => setBackupCodes(undefined)}>
              I&apos;ve saved them
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={isRegenerateOpen}
        onOpenChange={setIsRegenerateOpen}
        title="Regenerate backup codes?"
        description="Every code in your current set stops working immediately. The new set is shown once."
        confirmLabel="Regenerate"
        isLoading={isRegenerating}
        onConfirm={() =>
          regenerate(manageCode, {
            onSuccess: (data) => {
              setBackupCodes(data.backupCodes);
              setIsRegenerateOpen(false);
              resetCodeInputs();
            },
            onError: () => setIsRegenerateOpen(false),
          })
        }
      />

      <ConfirmDialog
        open={isDisableOpen}
        onOpenChange={setIsDisableOpen}
        title="Remove the authenticator?"
        description="This also deletes your backup codes. The emailed one-time code becomes the only way into this account — if mail delivery fails, there is no remote way back in."
        confirmLabel="Remove"
        destructive
        isLoading={isDisabling}
        onConfirm={() =>
          disable(manageCode, {
            onSuccess: () => {
              setIsDisableOpen(false);
              resetCodeInputs();
            },
            onError: () => setIsDisableOpen(false),
          })
        }
      />

      <ConfirmDialog
        open={isLogoutAllOpen}
        onOpenChange={setIsLogoutAllOpen}
        title="Sign out everywhere?"
        description="Ends every session for this account, including this one. You will need to sign in again."
        confirmLabel="Sign out everywhere"
        destructive
        isLoading={isLoggingOut}
        onConfirm={() => logout(true)}
      />
    </div>
  );
}
