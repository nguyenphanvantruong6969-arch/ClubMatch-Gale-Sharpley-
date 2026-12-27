// AV1 (ASVS 14.3.1): phiên của trình duyệt này còn không. Chỉ nói "het" khi chắc chắn, để mất mạng hay dịch vụ lỗi không đẩy ai ra.
import { COOKIE_PHIEN, neonAuthEnv } from "./neon";
import { HAN_CHO_MS } from "../bao_mat/han_cho";
import { cookieNeonAuth } from "../bao_mat/header_ra";

export type TrangThaiPhien = "con" | "het" | "khong_ro";

/** Phiên còn bao lâu (mili-giây), để trang đang mở tự che khi tới giờ dù đã mất kết nối (AV2, ASVS 14.3.1). `null` = không biết. */
export async function phienConLai(
  cookie: { name: string; value: string }[],
  env: Record<string, string | undefined> = process.env,
  goi: typeof fetch = fetch,
): Promise<number | null> {
  const cfg = neonAuthEnv(env);
  const chuyen = cfg && cookieNeonAuth(cookie);
  if (!cfg || !chuyen) return null;
  try {
    const res = await goi(`${cfg.baseUrl}/get-session?disableCookieCache=true&disableRefresh=true`, {
      headers: { Cookie: chuyen, Origin: env.NEXT_PUBLIC_SITE_URL ?? "https://clubmatch-mauve.vercel.app" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(HAN_CHO_MS.xacThuc),
    });
    const s = res.ok ? ((await res.json()) as { session?: { expiresAt?: string } } | null)?.session : null;
    const t = new Date(s?.expiresAt ?? "").getTime();
    return Number.isFinite(t) ? Math.max(t - Date.now(), 0) : null;
  } catch {
    return null;
  }
}

export async function trangThaiPhien(
  cookie: { name: string; value: string }[],
  env: Record<string, string | undefined> = process.env,
  goi: typeof fetch = fetch,
): Promise<TrangThaiPhien> {
  const cfg = neonAuthEnv(env);
  if (!cfg) return "khong_ro";
  if (!cookie.some((c) => c.name === COOKIE_PHIEN)) return "het";
  const chuyen = cookieNeonAuth(cookie);
  if (chuyen === null) return "khong_ro";
  try {
    const res = await goi(`${cfg.baseUrl}/token`, {
      headers: {
        Cookie: chuyen,
        Origin: env.NEXT_PUBLIC_SITE_URL ?? "https://clubmatch-mauve.vercel.app",
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(HAN_CHO_MS.xacThuc),
    });
    if (res.status === 401) return "het";
    return res.ok ? "con" : "khong_ro";
  } catch {
    return "khong_ro";
  }
}
