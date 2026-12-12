import { createNeonAuth } from "@neon/auth/next/server";

/**
 * Neon Auth (C2): Better Auth do Neon chạy hộ. Chỉ máy chủ và proxy dùng tệp này; không có `server-only` vì proxy cũng
 * nhập nó. Khóa ký cookie chỉ đọc ở đây, không bao giờ mang tiền tố NEXT_PUBLIC_.
 */
export type NeonAuth = ReturnType<typeof createNeonAuth>;

export function neonAuthEnv(env: Record<string, string | undefined> = process.env): { baseUrl: string; secret: string } | null {
  const baseUrl = (env.NEON_AUTH_BASE_URL ?? "").replace(/\/+$/, "");
  const secret = env.NEON_AUTH_COOKIE_SECRET ?? "";
  return baseUrl.startsWith("https://") && secret.length >= 32 ? { baseUrl, secret } : null;
}

let inst: NeonAuth | null | undefined;

/** Một phiên bản cho cả tiến trình; null khi chưa cấu hình (máy dev, bản dựng CI). */
export function neonAuth(): NeonAuth | null {
  if (inst === undefined) {
    const env = neonAuthEnv();
    inst = env ? createNeonAuth({ baseUrl: env.baseUrl, cookies: { secret: env.secret } }) : null;
  }
  return inst;
}

/** Tên cookie phiên của Neon Auth (`__Secure-neon-auth.session_token`); chỉ dùng để biết có nên làm mới phiên không. */
export const COOKIE_PHIEN = "__Secure-neon-auth.session_token";
