import apiClient from "../index";
import type {
  AdminAuthMethod,
  AdminIdentity,
  AuthResponse,
  BackupCodesResponse,
  CodeLoginPayload,
  IdentifyPayload,
  OtpChallenge,
  OtpRequestPayload,
  OtpVerifyPayload,
  StaffLoginPayload,
  TotpSetupResponse,
  TotpStatus,
  User,
} from "@/types/auth";

/**
 * Asks how an address signs in: staff get `PASSWORD`, a Super Admin with a
 * confirmed authenticator gets `TOTP` (no email dispatched), and a Super Admin
 * without TOTP gets `OTP` with the code sent in the same round trip.
 *
 * Answers `200 { method }`, `404 ACCOUNT_NOT_FOUND`, or `403 ACCOUNT_INACTIVE`.
 * Note this necessarily tells an unauthenticated caller whether an address is
 * an admin, and which kind; it is not the no-oracle behaviour `/otp/request`
 * has. What it buys is that codes are never dispatched to addresses that
 * cannot use them.
 */
export const identifyAdmin = async (
  data: IdentifyPayload,
): Promise<AdminIdentity> => {
  const { data: body } = await apiClient.post<{
    method: AdminAuthMethod;
    codeSent?: boolean;
    codeAlreadyPending?: boolean;
    retryAfterSeconds?: number;
    expiresInSeconds?: number;
    challengeId?: string;
    expiresAt?: string;
    email?: string;
    name?: string;
  }>("/admin/auth/identify", data);

  return {
    email: body.email ?? data.email,
    method: body.method,
    codeSent: body.codeSent === true,
    codeAlreadyPending: body.codeAlreadyPending === true,
    retryAfterSeconds: body.retryAfterSeconds,
    expiresInSeconds: body.expiresInSeconds,
    name: body.name,
    challengeId: body.challengeId,
    expiresAt: body.expiresAt,
  };
};

/**
 * Password sign-in, for STAFF admins only.
 *
 * The Super Administrator has no password stored at all and always receives a
 * 401 here — that account signs in with a one-time code, an authenticator, or
 * a backup code.
 */
export const loginStaff = async (
  data: StaffLoginPayload,
): Promise<AuthResponse> => {
  const response = await apiClient.post<AuthResponse>(
    "/admin/auth/login",
    data,
  );
  return response.data;
};

/**
 * Requests or re-sends an emailed Super Admin sign-in code. Used both to resend
 * on the OTP step and as the on-demand email fallback from the TOTP step.
 *
 * Each call issues a new challenge and returns its id; only that id verifies
 * the new code. Throttled calls are refused with `429 OTP_THROTTLED`, the
 * wait in `details`.
 */
export const requestOtp = async (
  data: OtpRequestPayload,
): Promise<OtpChallenge> => {
  const { data: body } = await apiClient.post<OtpChallenge>(
    "/admin/auth/otp/request",
    data,
  );
  return {
    challengeId: body.challengeId,
    expiresAt: body.expiresAt,
    expiresInSeconds: body.expiresInSeconds,
  };
};

/**
 * Exchanges an emailed code for a session. 6 digits, 10 minutes, 3 attempts.
 * Must carry the `challengeId` returned with that code (v7.0.0).
 */
export const verifyOtp = async (
  data: OtpVerifyPayload,
): Promise<AuthResponse> => {
  const response = await apiClient.post<AuthResponse>(
    "/admin/auth/otp/verify",
    data,
  );
  return response.data;
};

/**
 * Signs in with an authenticator app code.
 *
 * This is the path that does not touch email, so it is the way in during an
 * email outage. A code cannot be reused, even inside its own 30-second window.
 */
export const verifyTotp = async (
  data: CodeLoginPayload,
): Promise<AuthResponse> => {
  const response = await apiClient.post<AuthResponse>(
    "/admin/auth/totp/verify",
    data,
  );
  return response.data;
};

/**
 * Signs in with one of the ten single-use backup codes.
 * Case, spacing, and the dash are ignored by the server.
 */
export const verifyBackupCode = async (
  data: CodeLoginPayload,
): Promise<AuthResponse> => {
  const response = await apiClient.post<AuthResponse>(
    "/admin/auth/backup-code/verify",
    data,
  );
  return response.data;
};

/**
 * Ends the session server-side. Revocation is immediate — the middleware
 * checks it on every request, so the token stops working at once rather than
 * running out its remaining lifetime.
 *
 * @param all - End every session for this admin, not just this one.
 */
export const logout = async (all = false): Promise<void> => {
  await apiClient.post("/admin/auth/logout", null, {
    params: all ? { all: "true" } : undefined,
  });
};

/**
 * Fetches the currently authenticated admin's profile.
 * The API returns the admin object directly at the top level.
 */
export const getMe = async (): Promise<User> => {
  const response = await apiClient.get<User>("/admin/auth/me");
  return response.data;
};

/** Whether the signed-in admin has an authenticator, and codes left. */
export const getTotpStatus = async (): Promise<TotpStatus> => {
  const { data } = await apiClient.get<TotpStatus>("/admin/auth/totp");
  return data;
};

/**
 * Begins enrollment, returning a secret and an `otpauth://` URI.
 * The secret stays inert until `confirmTotp` accepts a code from it, so an
 * abandoned enrollment never becomes a usable second factor.
 */
export const startTotpSetup = async (): Promise<TotpSetupResponse> => {
  const { data } = await apiClient.post<TotpSetupResponse>(
    "/admin/auth/totp/setup",
  );
  return data;
};

/**
 * Confirms enrollment and returns the backup codes.
 *
 * The only time the codes are ever transmitted — only their hashes are stored,
 * so a lost set must be regenerated rather than re-read.
 */
export const confirmTotpSetup = async (
  code: string,
): Promise<BackupCodesResponse> => {
  const { data } = await apiClient.post<BackupCodesResponse>(
    "/admin/auth/totp/confirm",
    { code },
  );
  return data;
};

/**
 * Removes the authenticator and its backup codes. Requires a *current*
 * authenticator code, so a stolen session alone cannot strip the second factor.
 */
export const disableTotp = async (code: string): Promise<void> => {
  await apiClient.delete("/admin/auth/totp", { data: { code } });
};

/** Issues a fresh set of backup codes, invalidating every previous one. */
export const regenerateBackupCodes = async (
  code: string,
): Promise<BackupCodesResponse> => {
  const { data } = await apiClient.post<BackupCodesResponse>(
    "/admin/auth/backup-codes/regenerate",
    { code },
  );
  return data;
};
