import { fail, ok, type ActionResult } from "./result";
import { normalizeCode, normalizeEmail } from "./validate";

/** The slice of `supabase.auth` the flows need (lets tests pass a fake). */
export type AuthApi = {
  signInWithOtp(args: { email: string; options?: { shouldCreateUser?: boolean } }): Promise<{ error: AuthErr | null }>;
  verifyOtp(args: { email: string; token: string; type: "email" }): Promise<{ error: AuthErr | null }>;
  signInWithOAuth(args: {
    provider: "google";
    options: { redirectTo: string; skipBrowserRedirect: true };
  }): Promise<{ data: { url: string | null }; error: AuthErr | null }>;
};
export type AuthErr = { status?: number; code?: string; message?: string };

export type Deps = { auth: AuthApi | null; verifyCaptcha: (token: string | null) => Promise<boolean> };

const isRateLimit = (e: AuthErr) => e.status === 429 || (e.code ?? "").includes("rate_limit");

/** Step 1 of email sign-in: Turnstile first, then ask Supabase to email a 6-digit code. */
export async function requestOtpFlow(
  input: { email: unknown; captchaToken: string | null },
  deps: Deps,
): Promise<ActionResult<{ email: string }>> {
  const email = normalizeEmail(input.email);
  if (!email) return fail("auth.invalid_email");
  if (!deps.auth) return fail("auth.not_configured");
  if (!(await deps.verifyCaptcha(input.captchaToken))) return fail("auth.captcha_failed");
  const { error } = await deps.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) return fail(isRateLimit(error) ? "auth.rate_limited" : "auth.failed");
  return ok({ email });
}

/** Step 2: the code is checked by Supabase; on success the SSR client has already written the session cookies. */
export async function verifyOtpFlow(input: { email: unknown; code: unknown }, deps: Deps): Promise<ActionResult> {
  const email = normalizeEmail(input.email);
  if (!email) return fail("auth.invalid_email");
  const token = normalizeCode(input.code);
  if (!token) return fail("auth.invalid_code");
  if (!deps.auth) return fail("auth.not_configured");
  const { error } = await deps.auth.verifyOtp({ email, token, type: "email" });
  if (error) {
    if (isRateLimit(error)) return fail("auth.rate_limited");
    return fail((error.code ?? "").includes("expired") ? "auth.code_expired" : "auth.code_wrong");
  }
  return ok(null);
}

/** Google sign-in: returns the provider URL. `redirectTo` must be built from our own origin, never from request input. */
export async function googleFlow(redirectTo: string, deps: Deps): Promise<ActionResult<{ url: string }>> {
  if (!deps.auth) return fail("auth.not_configured");
  const { data, error } = await deps.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error || !data.url) return fail("auth.failed");
  return ok({ url: data.url });
}
