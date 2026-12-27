import "server-only";
import { cookies } from "next/headers";
import { SITE_URL } from "@/i18n/config";
import { neonAuthEnv } from "./neon";
import { HAN_CHO_MS } from "@/lib/bao_mat/han_cho";
import { cookieNeonAuth } from "@/lib/bao_mat/header_ra";
import { ghiSuKien } from "@/lib/bao_mat/nhat_ky_bao_mat";

/**
 * AV1: đọc phiên lúc dựng trang. Gọi thẳng dịch vụ và BỎ QUA Set-Cookie (như `token.ts`): Server Component không được
 * ghi cookie, còn SDK thì ghi. `null` = không đọc được.
 */
export type PhienDichVu = { id: string; createdAt: string; userAgent?: string | null };

async function doc(duong: string): Promise<unknown> {
  const store = await cookies();
  const env = neonAuthEnv();
  if (!env) return null;
  const cookie = cookieNeonAuth(store.getAll());
  if (cookie === null) return null;
  try {
    const res = await fetch(`${env.baseUrl}/${duong}`, {
      headers: { Cookie: cookie, Origin: process.env.NEXT_PUBLIC_SITE_URL ?? SITE_URL },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(HAN_CHO_MS.xacThuc),
    });
    return res.ok ? ((await res.json()) as unknown) : null;
  } catch {
    ghiSuKien("loi_kiem_soat", "that_bai", { duong: "/dich-vu-dang-nhap", lyDo: "doc_phien" }); // ASVS 16.3.4
    return null;
  }
}

export async function phienHienTai(): Promise<PhienDichVu | null> {
  const r = (await doc("get-session?disableCookieCache=true&disableRefresh=true")) as { session?: PhienDichVu } | null;
  return r?.session ?? null;
}

export async function dsPhien(): Promise<PhienDichVu[] | null> {
  const r = await doc("list-sessions");
  return Array.isArray(r) ? (r as PhienDichVu[]) : null;
}
