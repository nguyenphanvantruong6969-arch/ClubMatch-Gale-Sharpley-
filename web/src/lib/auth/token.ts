import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { SITE_URL } from "@/i18n/config";
import { COOKIE_PHIEN, neonAuthEnv } from "./neon";
import { ghiSuKien } from "@/lib/bao_mat/nhat_ky_bao_mat";
import { HAN_CHO_MS } from "@/lib/bao_mat/han_cho";
import { cookieNeonAuth, headerVua } from "@/lib/bao_mat/header_ra";

const JWT = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*$/;

/**
 * JWT ngắn hạn (15 phút, EdDSA) của người đang đăng nhập, do Neon Auth ký sau khi tự kiểm phiên. Gửi kèm mọi lời gọi
 * Data API để RLS biết là ai. Gọi thẳng `/token` và BỎ QUA Set-Cookie: trang (Server Component) không được ghi cookie;
 * proxy lo làm mới phiên. Một lần mỗi yêu cầu (React `cache`). Không phiên hoặc lỗi mạng = chưa đăng nhập.
 */
export const layJwt = cache(async (): Promise<string | null> => {
  const store = await cookies(); // luôn gọi: mọi trang hỏi người dùng đều động, dù đã cấu hình hay chưa
  const env = neonAuthEnv();
  if (!env || !store.get(COOKIE_PHIEN)) return null;
  const cookie = cookieNeonAuth(store.getAll());
  if (cookie === null) return null;
  try {
    const res = await fetch(`${env.baseUrl}/token`, {
      headers: { Cookie: cookie, Origin: process.env.NEXT_PUBLIC_SITE_URL ?? SITE_URL },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(HAN_CHO_MS.xacThuc),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { token?: unknown };
    return typeof body.token === "string" && JWT.test(body.token) && headerVua(`Bearer ${body.token}`) ? body.token : null;
  } catch {
    ghiSuKien("loi_kiem_soat", "that_bai", { duong: "/dich-vu-dang-nhap", lyDo: "token" });
    return null;
  }
});
