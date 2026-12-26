// NN1: ngôn ngữ người dùng ĐÃ CHỌN bằng nút VI / EN, lưu trong cookie `cm_ngon_ngu` (chỉ "vi" hoặc "en", không gửi đi đâu).
// Chỉ ghi khi bấm nút. Không đoán từ trình duyệt, không ghi khi chỉ mở một liên kết.
import { isLocale, type Locale } from "@/i18n/config";
import { docChuoiCookie, tenCookie } from "../bao_mat/ten_cookie";
import { doiDuong, ngonNguCuaDuong } from "./duong";

export const COOKIE_NGON_NGU = "cm_ngon_ngu";

export const ghiNgonNgu = (l: Locale, https = false): string =>
  `${tenCookie(COOKIE_NGON_NGU, https)}=${l}; Path=/; Max-Age=31536000; SameSite=Lax${https ? "; Secure" : ""}`;

/** Đọc từ `document.cookie`. Thiếu hoặc giá trị lạ: null (chưa chọn). */
export function docNgonNgu(cookie: string | null | undefined): Locale | null {
  const v = docChuoiCookie(cookie, COOKIE_NGON_NGU);
  return isLocale(v) ? v : null;
}

const mayChu = (diaChi: string | null): string | null => (diaChi && URL.canParse(diaChi) ? new URL(diaChi).host : null);

/**
 * Người đã chọn một ngôn ngữ mà mở web bằng địa chỉ của ngôn ngữ kia (gõ tay, dấu trang, liên kết bạn bè gửi): đưa tới đúng trang đó
 * bằng ngôn ngữ đã chọn. Trả về đường mới, hoặc null khi giữ nguyên.
 * - Chưa chọn bao giờ (kể cả máy tìm kiếm): luôn giữ nguyên, nên mỗi địa chỉ vẫn mở đúng ngôn ngữ của nó.
 * - Đi từ chính trang này (`Referer` cùng máy chủ: mở thẻ mới từ nút VI / EN): địa chỉ là ý muốn của người dùng.
 *
 * Không dựa vào `Sec-Fetch-*`: từ lần vào thứ hai, service worker (`public/sw.js`) gửi lại yêu cầu mở trang, và khi đó trình duyệt không
 * còn ghi `document` / `none`. `Accept` và `Referer` thì được giữ nguyên. Dữ liệu của router không xin `text/html`.
 */
export function duongDaChon(yc: { method: string; pathname: string; chon: string | null | undefined; accept: string | null; referer: string | null; host: string | null }): string | null {
  if (yc.method !== "GET" || !yc.accept?.includes("text/html") || (yc.host && mayChu(yc.referer) === yc.host)) return null;
  if (!isLocale(yc.chon ?? undefined) || yc.chon === ngonNguCuaDuong(yc.pathname)) return null;
  return doiDuong(yc.pathname, yc.chon as Locale);
}
