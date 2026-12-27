// AV1 (ASVS 7.2.4): đăng nhập (kể cả đăng nhập lại) tạo phiên mới thì phiên trình duyệt này đang cầm bị đóng ở dịch vụ.
// Lỗi ở đây không chặn đăng nhập: phiên cũ vẫn tự hết hạn như trước.
import { cookies } from "next/headers";
import { ResponseCookies } from "next/dist/server/web/spec-extension/cookies";
import { SITE_URL } from "@/i18n/config";
import { COOKIE_PHIEN, neonAuthEnv } from "./neon";
import { HAN_CHO_MS } from "../bao_mat/han_cho";
import { headerVua } from "../bao_mat/header_ra";
import { ghiSuKien } from "../bao_mat/nhat_ky_bao_mat";

export async function tokenPhien(): Promise<string | null> {
  return (await cookies()).get(COOKIE_PHIEN)?.value || null;
}

/** Token phiên mới trong `Set-Cookie` của một phản hồi; null nếu phản hồi không đặt phiên. */
export function tokenDatMoi(h: Headers): string | null {
  return new ResponseCookies(h).get(COOKIE_PHIEN)?.value || null;
}

/** Chỉ đóng khi chắc chắn đã có phiên MỚI khác phiên cũ, để không bao giờ đóng nhầm phiên vừa tạo. */
export async function dongPhienCu(cu: string | null, moi: string | null, goi: typeof fetch = fetch): Promise<void> {
  const cfg = neonAuthEnv();
  if (!cfg || !cu || !moi || cu === moi) return;
  const cookie = `${COOKIE_PHIEN}=${cu}`;
  if (!headerVua(cookie)) return;
  try {
    await goi(`${cfg.baseUrl}/sign-out`, {
      method: "POST",
      headers: { Cookie: cookie, Origin: process.env.NEXT_PUBLIC_SITE_URL ?? SITE_URL, "Content-Type": "application/json" },
      body: "{}",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(HAN_CHO_MS.xacThuc),
    });
  } catch {
    ghiSuKien("loi_kiem_soat", "that_bai", { duong: "/dich-vu-dang-nhap", lyDo: "dong_phien_cu" }); // không chặn đăng nhập
  }
}
