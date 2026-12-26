import "server-only";
import type { AuthApi, AuthErr } from "./flows";
import type { NhaCungCap } from "./nha_cung_cap";
import { neonAuth } from "./neon";

type Res<T = unknown> = Promise<{ data: T | null; error: AuthErr | null }>;

/**
 * Các lời gọi Neon Auth mà ta dùng. Gói `@neon/auth` 0.8.2 có sẵn các đường này lúc chạy (`email-otp/...`,
 * `sign-in/email-otp`, `sign-in/social`) nhưng kiểu TypeScript phía máy chủ chưa khai báo plugin email OTP, nên ta tự khai.
 */
type NeonOtpApi = {
  emailOtp: { sendVerificationOtp(a: { email: string; type: "sign-in" }): Res };
  signIn: {
    emailOtp(a: { email: string; otp: string }): Res;
    social(a: { provider: NhaCungCap; callbackURL: string; errorCallbackURL?: string; disableRedirect?: boolean }): Res<{ url?: string | null }>;
  };
};

/** Nối các luồng đăng nhập với Neon Auth. Chỉ gọi từ server action (nơi được ghi cookie phiên). */
export function neonAuthApi(): AuthApi | null {
  const auth = neonAuth() as unknown as NeonOtpApi | null;
  if (!auth) return null;
  return {
    sendOtp: (email) => auth.emailOtp.sendVerificationOtp({ email, type: "sign-in" }),
    verifyOtp: (email, otp) => auth.signIn.emailOtp({ email, otp }),
    socialUrl: (provider, callbackURL) =>
      auth.signIn.social({ provider, callbackURL, errorCallbackURL: callbackURL, disableRedirect: true }),
  };
}
