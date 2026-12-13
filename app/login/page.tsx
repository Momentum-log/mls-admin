"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  getIdentifyErrorMessage,
  useIdentifyAdmin,
  useRequestOtp,
  useStaffLogin,
  useVerifyBackupCode,
  useVerifyOtp,
  useVerifyTotp,
} from "@/hooks/auth/use-auth";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SessionNotice } from "@/components/auth/session-notice";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { LoginBackground } from "@/components/login-background";
import type { AdminIdentity } from "@/types/auth";
import { loadOtpChallenge, saveOtpChallenge } from "@/lib/auth/session";

/**
 * Seconds before an emailed code can be requested again.
 * The server throttles to one per minute, so asking sooner only earns a
 * silent no-op.
 */
const RESEND_COOLDOWN_SECONDS = 60;

const APP_VERSION = "1.21.0";

const emailSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

const passwordSchema = z.object({
  password: z.string().min(1, "Password is required"),
});

const sixDigitSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"),
});

const backupSchema = z.object({
  code: z.string().min(1, "Enter one of your backup codes"),
});

/** Which credential is being collected. */
type Step = "email" | "password" | "otp" | "totp" | "backup";

/**
 * The address the remaining steps are working on, with a way back.
 *
 * Every step after the first is about one specific account, and getting the
 * address wrong is the most likely reason to be stuck — so it stays on screen
 * and stays changeable.
 */
function AccountChip({
  email,
  onChange,
  disabled,
}: {
  email: string;
  onChange: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-3.5 py-2.5">
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">Signing in as</p>
        <p className="truncate text-sm font-semibold text-admin-ink">{email}</p>
      </div>
      <button
        type="button"
        onClick={onChange}
        disabled={disabled}
        className="flex shrink-0 items-center gap-1 text-xs font-semibold text-primary transition-colors hover:text-brand-blue-hover disabled:text-muted-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Change
      </button>
    </div>
  );
}

/**
 * Admin sign-in.
 *
 * One email field to start. The server decides what to ask for next: a Super
 * Administrator with an authenticator enrolled gets the TOTP step (with an
 * option to request an email code instead); a Super Administrator without TOTP
 * gets a one-time code already sent by email; a staff admin gets a password
 * field; an address belonging to none of these is refused up front.
 */
export default function LoginPage() {
  const [step, setStep] = useState<Step>("email");
  const [identity, setIdentity] = useState<AdminIdentity>();
  const [showPassword, setShowPassword] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  /**
   * Names the code this page will verify. Verification is bound to it, so it
   * is replaced by every resend and never cleared by a throttled lookup.
   */
  const [challengeId, setChallengeId] = useState<string>();

  const { mutate: identify, isPending: isIdentifying } = useIdentifyAdmin();
  const { mutate: staffLogin, isPending: isStaffPending } = useStaffLogin();
  const { mutate: requestOtp, isPending: isRequesting } = useRequestOtp();
  const { mutate: verifyOtp, isPending: isVerifyingOtp } = useVerifyOtp();
  const { mutate: verifyTotp, isPending: isVerifyingTotp } = useVerifyTotp();
  const { mutate: verifyBackup, isPending: isVerifyingBackup } =
    useVerifyBackupCode();

  const emailForm = useForm<z.infer<typeof emailSchema>>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  });

  const passwordForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: "" },
  });

  const otpForm = useForm<z.infer<typeof sixDigitSchema>>({
    resolver: zodResolver(sixDigitSchema),
    defaultValues: { code: "" },
  });

  const totpForm = useForm<z.infer<typeof sixDigitSchema>>({
    resolver: zodResolver(sixDigitSchema),
    defaultValues: { code: "" },
  });

  const backupForm = useForm<z.infer<typeof backupSchema>>({
    resolver: zodResolver(backupSchema),
    defaultValues: { code: "" },
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const email = identity?.email ?? "";
  /** Whether a usable code is sitting in the inbox for this address. */
  const hasLiveCode = Boolean(challengeId);
  /** "10 minutes", from the server's own figure when it sends one. */
  const codeValidityLabel = (() => {
    const seconds = identity?.expiresInSeconds ?? 600;
    const minutes = Math.round(seconds / 60);
    return minutes >= 1
      ? `${minutes} minute${minutes === 1 ? "" : "s"}`
      : `${seconds} seconds`;
  })();

  /** Looks the address up and moves to whichever credential it needs. */
  function onIdentify(values: z.infer<typeof emailSchema>) {
    identify(values, {
      onSuccess: (result) => {
        setIdentity(result);
        if (result.method === "TOTP") {
          setStep("totp");
          return;
        }
        if (result.method === "OTP") {
          setStep("otp");
          const challenge = result.challengeId
            ? { challengeId: result.challengeId, expiresAt: result.expiresAt }
            : loadOtpChallenge(result.email);
          if (challenge && result.challengeId) {
            saveOtpChallenge(result.email, challenge);
          }
          setChallengeId(challenge?.challengeId);
          setCooldown(
            result.retryAfterSeconds && result.retryAfterSeconds > 0
              ? Math.ceil(result.retryAfterSeconds)
              : RESEND_COOLDOWN_SECONDS,
          );
          return;
        }
        setStep("password");
      },
      onError: (error) => {
        emailForm.setError("email", { message: getIdentifyErrorMessage(error) });
      },
    });
  }

  /** Requests an emailed OTP on demand when switching away from TOTP. */
  function onRequestEmailOtpFromTotp() {
    requestOtp(
      { email },
      {
        onSuccess: (challenge) => {
          saveOtpChallenge(email, challenge);
          setChallengeId(challenge.challengeId);
          setIdentity((prev) =>
            prev
              ? {
                  ...prev,
                  codeSent: true,
                  codeAlreadyPending: false,
                  challengeId: challenge.challengeId,
                  expiresAt: challenge.expiresAt,
                  expiresInSeconds:
                    challenge.expiresInSeconds ?? prev.expiresInSeconds,
                }
              : prev,
          );
          setCooldown(RESEND_COOLDOWN_SECONDS);
          setStep("otp");
        },
      },
    );
  }

  /** Returns to the address step, clearing every credential field. */
  function restart() {
    setStep("email");
    setIdentity(undefined);
    setChallengeId(undefined);
    setCooldown(0);
    setShowPassword(false);
    passwordForm.reset();
    otpForm.reset();
    totpForm.reset();
    backupForm.reset();
  }

  /**
   * Jumps straight to the authenticator without a lookup.
   *
   * The authenticator exists for the case where email is unavailable, and the
   * lookup sends an email on the Super Admin path — so routing this escape
   * hatch through it would tie the one path that survives an outage to the
   * thing that is down.
   */
  function skipToAuthenticator() {
    const typed = emailForm.getValues("email");
    if (!emailSchema.safeParse({ email: typed }).success) {
      emailForm.setError("email", {
        message: "Enter your email address first",
      });
      return;
    }
    setIdentity({
      email: typed,
      method: "TOTP",
      codeSent: false,
      codeAlreadyPending: false,
    });
    setStep("totp");
  }

  const headings: Record<Step, { title: string; blurb: string }> = {
    email: {
      title: "Sign in",
      blurb: "Enter your work email to continue.",
    },
    password: {
      title: "Enter your password",
      blurb: "This account signs in with a password.",
    },
    otp: {
      title: "Check your email",
      blurb: !hasLiveCode
        ? "A code was requested for this account moments ago. Request a new one when the timer ends."
        : identity?.codeSent
          ? `We sent a 6-digit code. It expires in ${codeValidityLabel}.`
          : "A code is already waiting in your inbox and is still valid — we didn't send a new one.",
    },
    totp: {
      title: "Two-step verification",
      blurb: "Enter the 6-digit code from your authenticator app.",
    },
    backup: {
      title: "Use a backup code",
      blurb: "Each code works once. After signing in, generate new ones in Security.",
    },
  };

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground font-sans">
      {/* Left Brand Rail (Desktop, matches Login.dc.html) */}
      <aside className="relative hidden lg:flex lg:w-[460px] xl:w-[520px] shrink-0 flex-col justify-between bg-brand-blue p-12 text-primary-foreground overflow-hidden">
        <LoginBackground />

        <div className="relative z-10 text-xl font-extrabold tracking-tight">
          Momentum <span className="text-brand-yellow">Admin</span>
        </div>

        <div className="relative z-10 flex flex-col gap-3 max-w-sm">
          <h1 className="text-4xl font-extrabold tracking-tight leading-tight">
            Staff console
          </h1>
          <p className="text-base leading-relaxed text-primary-foreground/80">
            For Momentum Logistics staff only. Every sign-in is logged and only
            one session may be active per admin.
          </p>
        </div>

        <span className="relative z-10 text-[13px] text-primary-foreground/70 font-mono">
          v{APP_VERSION} &middot; Momentum Logistics Service
        </span>
      </aside>

      {/* Right Main Card */}
      <main className="flex flex-1 items-center justify-center p-6 md:p-10">
        <section
          aria-labelledby="login-heading"
          className="w-full max-w-[440px] rounded-[var(--a-radius)] border border-border bg-card p-7 md:p-8"
        >
          {/* Mobile Wordmark */}
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <span className="text-lg font-extrabold tracking-tight text-admin-ink">
              Momentum <span className="text-primary">Admin</span>
            </span>
            <span className="rounded-md bg-foreground px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-primary-foreground">
              Staff
            </span>
          </div>

          <SessionNotice />

          <div className="mb-6 space-y-1">
            <h2
              id="login-heading"
              className="text-2xl font-bold tracking-tight text-admin-ink"
            >
              {headings[step].title}
            </h2>
            <p className="text-sm text-muted-foreground">
              {headings[step].blurb}
            </p>
          </div>

          {/* Each step keys its own form so React never reuses an input across steps. */}
          {step === "email" ? (
            <Form key="email" {...emailForm}>
              <form
                onSubmit={emailForm.handleSubmit(onIdentify)}
                className="space-y-5"
              >
                <FormField
                  control={emailForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[13px] font-semibold text-admin-strong">
                        Work email
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          autoComplete="username"
                          autoFocus
                          placeholder="name@momentumlogistics.pl"
                          className="h-11"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="w-full h-12"
                  disabled={isIdentifying}
                >
                  {isIdentifying ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      Continue
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </Button>

                <div className="flex flex-col items-center gap-2 border-t border-border/60 pt-5">
                  <button
                    type="button"
                    onClick={skipToAuthenticator}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-admin-subtle transition-colors hover:text-primary"
                  >
                    <Smartphone className="h-4 w-4" aria-hidden="true" />
                    Use an authenticator app instead
                  </button>
                  <p className="text-center text-xs text-muted-foreground">
                    Use the authenticator if email delivery is unavailable.
                  </p>
                </div>
              </form>
            </Form>
          ) : step === "password" ? (
            <Form key="password" {...passwordForm}>
              <form
                onSubmit={passwordForm.handleSubmit((values) =>
                  staffLogin({ email, password: values.password }),
                )}
                className="space-y-5"
              >
                <AccountChip
                  email={email}
                  onChange={restart}
                  disabled={isStaffPending}
                />

                <FormField
                  control={passwordForm.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[13px] font-semibold text-admin-strong">
                        Password
                      </FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            type={showPassword ? "text" : "password"}
                            autoComplete="current-password"
                            autoFocus
                            placeholder="Enter your password"
                            className="h-11 pr-11"
                            {...field}
                          />
                          <button
                            type="button"
                            aria-label={
                              showPassword ? "Hide password" : "Show password"
                            }
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-muted-foreground hover:text-primary transition-colors"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="w-full h-12"
                  disabled={isStaffPending}
                >
                  {isStaffPending ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      <Lock className="h-4 w-4" aria-hidden="true" />
                      Sign in
                    </>
                  )}
                </Button>

                <p className="text-center text-xs text-muted-foreground">
                  Lost your password? Ask a Super Administrator to reissue it —
                  there is no self-service reset.
                </p>
              </form>
            </Form>
          ) : step === "otp" ? (
            <Form key="otp" {...otpForm}>
              <form
                onSubmit={otpForm.handleSubmit(
                  (values) =>
                    challengeId &&
                    verifyOtp({ email, challengeId, otp: values.code }),
                )}
                className="space-y-5"
              >
                <AccountChip
                  email={email}
                  onChange={restart}
                  disabled={isVerifyingOtp}
                />

                <FormField
                  control={otpForm.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[13px] font-semibold text-admin-strong">
                        6-digit code
                      </FormLabel>
                      <FormControl>
                        <Input
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          autoFocus
                          placeholder="000000"
                          maxLength={6}
                          className="h-12 text-center text-xl font-mono tracking-[0.4em]"
                          {...field}
                          onChange={(e) =>
                            field.onChange(
                              e.target.value.replace(/\D/g, "").slice(0, 6),
                            )
                          }
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="w-full h-12"
                  disabled={isVerifyingOtp || !challengeId}
                >
                  {isVerifyingOtp ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      Verify &amp; sign in
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </Button>

                <div className="flex flex-col items-center gap-2">
                  <button
                    type="button"
                    disabled={cooldown > 0 || isRequesting}
                    onClick={() => {
                      requestOtp(
                        { email },
                        {
                          onSuccess: (challenge) => {
                            saveOtpChallenge(email, challenge);
                            setChallengeId(challenge.challengeId);
                            setCooldown(RESEND_COOLDOWN_SECONDS);
                          },
                        },
                      );
                    }}
                    className="text-sm font-semibold text-primary transition-colors hover:text-brand-blue-hover disabled:cursor-not-allowed disabled:text-muted-foreground"
                  >
                    {cooldown > 0
                      ? `Resend code in ${cooldown}s`
                      : "Resend code"}
                  </button>
                  <p className="text-center text-xs text-muted-foreground">
                    Requesting a new code replaces the current one. Codes allow
                    three attempts.
                  </p>
                </div>

                {identity?.method === "TOTP" && (
                  <div className="flex flex-col items-center gap-2.5 border-t border-border/60 pt-5">
                    <button
                      type="button"
                      onClick={() => setStep("totp")}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-admin-subtle transition-colors hover:text-primary"
                    >
                      <Smartphone className="h-4 w-4" aria-hidden="true" />
                      Use an authenticator app
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep("backup")}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-admin-subtle transition-colors hover:text-primary"
                    >
                      <KeyRound className="h-4 w-4" aria-hidden="true" />
                      Use a backup code
                    </button>
                  </div>
                )}
              </form>
            </Form>
          ) : step === "totp" ? (
            <Form key="totp" {...totpForm}>
              <form
                onSubmit={totpForm.handleSubmit((values) =>
                  verifyTotp({ email, code: values.code }),
                )}
                className="space-y-5"
              >
                <AccountChip
                  email={email}
                  onChange={restart}
                  disabled={isVerifyingTotp}
                />

                <FormField
                  control={totpForm.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[13px] font-semibold text-admin-strong">
                        6-digit code
                      </FormLabel>
                      <FormControl>
                        <Input
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          autoFocus
                          placeholder="000000"
                          maxLength={6}
                          className="h-12 text-center text-xl font-mono tracking-[0.4em]"
                          {...field}
                          onChange={(e) =>
                            field.onChange(
                              e.target.value.replace(/\D/g, "").slice(0, 6),
                            )
                          }
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="w-full h-12"
                  disabled={isVerifyingTotp}
                >
                  {isVerifyingTotp ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      Verify
                    </>
                  )}
                </Button>

                <div className="flex flex-col items-center gap-2.5 border-t border-border/60 pt-5">
                  {hasLiveCode ? (
                    <button
                      type="button"
                      onClick={() => setStep("otp")}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-admin-subtle transition-colors hover:text-primary"
                    >
                      <Mail className="h-4 w-4" aria-hidden="true" />
                      Back to emailed code
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isRequesting || isVerifyingTotp}
                      onClick={onRequestEmailOtpFromTotp}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-admin-subtle transition-colors hover:text-primary disabled:cursor-not-allowed disabled:text-muted-foreground"
                    >
                      {isRequesting ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Mail className="h-4 w-4" aria-hidden="true" />
                      )}
                      Send a code to my email instead
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setStep("backup")}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-admin-subtle transition-colors hover:text-primary"
                  >
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                    Use a backup code
                  </button>
                </div>
              </form>
            </Form>
          ) : (
            <Form key="backup" {...backupForm}>
              <form
                onSubmit={backupForm.handleSubmit((values) =>
                  verifyBackup({ email, code: values.code }),
                )}
                className="space-y-5"
              >
                <AccountChip
                  email={email}
                  onChange={restart}
                  disabled={isVerifyingBackup}
                />

                <FormField
                  control={backupForm.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[13px] font-semibold text-admin-strong">
                        Backup code
                      </FormLabel>
                      <FormControl>
                        <Input
                          autoFocus
                          placeholder="XXXX-XXXX"
                          className="h-12 text-center text-lg font-mono tracking-widest"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />

                <div className="mls-note mls-note-warn">
                  <span>
                    Each backup code works once. Case, spacing, and dashes are
                    ignored.
                  </span>
                </div>

                <Button
                  type="submit"
                  className="w-full h-12"
                  disabled={isVerifyingBackup}
                >
                  {isVerifyingBackup ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      Verify
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </Button>

                <div className="flex flex-col items-center gap-2 border-t border-border/60 pt-5">
                  <button
                    type="button"
                    onClick={() => setStep("totp")}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-admin-subtle transition-colors hover:text-primary"
                  >
                    <Smartphone className="h-4 w-4" aria-hidden="true" />
                    Use an authenticator app
                  </button>
                </div>
              </form>
            </Form>
          )}
        </section>
      </main>
    </div>
  );
}
