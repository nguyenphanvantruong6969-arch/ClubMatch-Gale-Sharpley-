import "server-only";
import type { AuthApi, AuthErr } from "./flows";
import type { NhaCungCap } from "./nha_cung_cap";
import { neonAuth } from "./neon";
import { coGhiLoi, ghiSuKien } from "../bao_mat/nhat_ky_bao_mat";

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

/** AV2 (ASVS 16.3.4): dịch vụ đăng nhập không trả lời hoặc tự lỗi (5xx) thì ghi một dòng; người dùng nhập sai (4xx) thì không. */
export async function ghiNeuHong<T extends { error: AuthErr | null }>(goi: () => Promise<T>): Promise<T> {
  const r = await coGhiLoi("/dich-vu-dang-nhap", "dang_nhap", goi);
  if ((r.error?.status ?? 0) >= 500) ghiSuKien("loi_kiem_soat", "that_bai", { duong: "/dich-vu-dang-nhap", lyDo: "dang_nhap_5xx" });
  return r;
}

/** Nối các luồng đăng nhập với Neon Auth. Chỉ gọi từ server action (nơi được ghi cookie phiên). */
export function neonAuthApi(): AuthApi | null {
  const auth = neonAuth() as unknown as NeonOtpApi | null;
  if (!auth) return null;
  return {
    sendOtp: (email) => ghiNeuHong(() => auth.emailOtp.sendVerificationOtp({ email, type: "sign-in" })),
    verifyOtp: (email, otp) => ghiNeuHong(() => auth.signIn.emailOtp({ email, otp })),
    socialUrl: (provider, callbackURL) =>
      ghiNeuHong(() => auth.signIn.social({ provider, callbackURL, errorCallbackURL: callbackURL, disableRedirect: true })),
  };
}
