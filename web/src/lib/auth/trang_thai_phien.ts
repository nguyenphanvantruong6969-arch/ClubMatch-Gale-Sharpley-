// AV1 (ASVS 14.3.1): phiên của trình duyệt này còn không. Chỉ nói "het" khi chắc chắn, để mất mạng hay dịch vụ lỗi không đẩy ai ra.
import { COOKIE_PHIEN, neonAuthEnv } from "./neon";
import { HAN_CHO_MS } from "../bao_mat/han_cho";
import { cookieNeonAuth } from "../bao_mat/header_ra";

export type TrangThaiPhien = "con" | "het" | "khong_ro";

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
