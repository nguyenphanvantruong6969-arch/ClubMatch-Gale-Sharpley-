import { HAN_CHO_MS } from "../bao_mat/han_cho";
import { ghiSuKien } from "../bao_mat/nhat_ky_bao_mat";
import "server-only";
import { dichDangNhapHopLe } from "../auth/dich_ngoai";

/**
 * MD5: gắn Google vào tài khoản bóng (người vừa vào bằng mã) để lần sau đăng nhập bằng Google, khỏi gõ mã. Gọi thẳng
 * `POST /link-social` của Neon Auth (Better Auth) bằng cookie phiên của chính người dùng; gói @neon/auth 0.8.2 chưa
 * khai báo đường này. Mã vẫn dùng được (không đụng mật khẩu) cho tới khi admin cấp lại.
 * `callbackURL` dựng từ gốc của trang, không bao giờ từ dữ liệu yêu cầu.
 */
export async function lienKetGoogle(a: {
  baseUrl: string;
  cookie: string;
  origin: string;
  callbackURL: string;
  fetcher?: typeof fetch;
}): Promise<{ url: string } | { loi: "khong_ho_tro" | "loi_chung" }> {
  try {
    const res = await (a.fetcher ?? fetch)(`${a.baseUrl.replace(/\/+$/, "")}/link-social`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: a.cookie, Origin: a.origin },
      body: JSON.stringify({ provider: "google", callbackURL: a.callbackURL, errorCallbackURL: a.callbackURL, disableRedirect: true }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(HAN_CHO_MS.xacThuc),
    });
    if (res.status === 404) return { loi: "khong_ho_tro" };
    if (!res.ok) return { loi: "loi_chung" };
    const body = (await res.json().catch(() => null)) as { url?: unknown } | null;
    const url = typeof body?.url === "string" ? body.url : "";
    return dichDangNhapHopLe(url, a.baseUrl) ? { url } : { loi: "loi_chung" };
  } catch {
    ghiSuKien("loi_kiem_soat", "that_bai", { duong: "/dich-vu-dang-nhap", lyDo: "gan_google" });
    return { loi: "loi_chung" };
  }
}
