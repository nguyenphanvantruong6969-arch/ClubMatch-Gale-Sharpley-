import { NHA_CUNG_CAP, type NhaCungCap } from "./nha_cung_cap";
import { fail, ok, type ActionResult } from "./result";
import { normalizeCode, normalizeEmail } from "./validate";
import { dichDangNhapHopLe } from "./dich_ngoai";

/** Lỗi trả về từ Neon Auth: `code` đã chuẩn hóa (vd. `over_request_rate_limit`), `message` là câu của máy chủ. */
export type AuthErr = { status?: number; code?: string; message?: string };
type Res<T = unknown> = Promise<{ data?: T | null; error: AuthErr | null }>;

/** Phần Neon Auth mà các luồng cần (để kiểm thử truyền bản giả). */
export type AuthApi = {
  sendOtp(email: string): Res;
  verifyOtp(email: string, otp: string): Res;
  socialUrl(provider: NhaCungCap, callbackURL: string): Res<{ url?: string | null }>;
};

export type Deps = { auth: AuthApi | null; verifyCaptcha: (token: string | null) => Promise<boolean> };

const text = (e: AuthErr) => `${e.code ?? ""} ${e.message ?? ""}`.toLowerCase();
const isRateLimit = (e: AuthErr) => e.status === 429 || /rate_limit|rate limit|too many/.test(text(e));

/** Bước 1 đăng nhập bằng email: Turnstile trước, rồi nhờ Neon Auth gửi mã 6 số. */
export async function requestOtpFlow(
  input: { email: unknown; captchaToken: string | null },
  deps: Deps,
): Promise<ActionResult<{ email: string }>> {
  const email = normalizeEmail(input.email);
  if (!email) return fail("auth.invalid_email");
  if (!deps.auth) return fail("auth.not_configured");
  if (!(await deps.verifyCaptcha(input.captchaToken))) return fail("auth.captcha_failed");
  const { error } = await deps.auth.sendOtp(email);
  if (error) return fail(isRateLimit(error) ? "auth.rate_limited" : "auth.failed");
  return ok({ email });
}

/** Bước 2: Neon Auth kiểm mã; thành công thì cookie phiên đã được ghi (server action được phép ghi cookie). */
export async function verifyOtpFlow(input: { email: unknown; code: unknown }, deps: Deps): Promise<ActionResult> {
  const email = normalizeEmail(input.email);
  if (!email) return fail("auth.invalid_email");
  const otp = normalizeCode(input.code);
  if (!otp) return fail("auth.invalid_code");
  if (!deps.auth) return fail("auth.not_configured");
  const { error } = await deps.auth.verifyOtp(email, otp);
  if (error) {
    if (isRateLimit(error)) return fail("auth.rate_limited");
    if ((error.status ?? 0) >= 500) return fail("auth.failed");
    return fail(text(error).includes("expired") ? "auth.code_expired" : "auth.code_wrong");
  }
  return ok(null);
}

/**
 * Đăng nhập qua nhà cung cấp ngoài: trả URL của họ. `provider` phải nằm trong danh sách cho phép và đang bật;
 * `callbackURL` phải dựng từ origin của ta, không bao giờ từ dữ liệu yêu cầu.
 */
export async function socialFlow(
  provider: NhaCungCap,
  callbackURL: string,
  deps: Deps & { nhaBat: readonly NhaCungCap[] },
): Promise<ActionResult<{ url: string }>> {
  if (!NHA_CUNG_CAP.includes(provider) || !deps.nhaBat.includes(provider)) return fail("auth.failed");
  if (!deps.auth) return fail("auth.not_configured");
  const { data, error } = await deps.auth.socialUrl(provider, callbackURL);
  const url = data?.url ?? "";
  if (error || !dichDangNhapHopLe(url, process.env.NEON_AUTH_BASE_URL)) return fail("auth.failed");
  return ok({ url });
}
