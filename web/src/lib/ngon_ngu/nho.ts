// NN1: ngôn ngữ người dùng ĐÃ CHỌN bằng nút VI / EN, lưu trong cookie `cm_ngon_ngu` (chỉ "vi" hoặc "en", không gửi đi đâu).
// Chỉ ghi khi bấm nút. Không đoán từ trình duyệt, không ghi khi chỉ mở một liên kết.
import { isLocale, type Locale } from "@/i18n/config";
import { doiDuong, ngonNguCuaDuong } from "./duong";

export const COOKIE_NGON_NGU = "cm_ngon_ngu";

export const ghiNgonNgu = (l: Locale): string => `${COOKIE_NGON_NGU}=${l}; Path=/; Max-Age=31536000; SameSite=Lax`;

/** Đọc từ `document.cookie`. Thiếu hoặc giá trị lạ: null (chưa chọn). */
export function docNgonNgu(cookie: string | null | undefined): Locale | null {
  const v = new RegExp(`(?:^|;\\s*)${COOKIE_NGON_NGU}=([^;]*)`).exec(cookie ?? "")?.[1];
  return isLocale(v) ? v : null;
}

/**
 * Người đã chọn một ngôn ngữ mà mở web bằng địa chỉ của ngôn ngữ kia (gõ tay, dấu trang, liên kết bạn bè gửi): đưa tới đúng trang đó
 * bằng ngôn ngữ đã chọn. Trả về đường mới, hoặc null khi giữ nguyên.
 * - Chưa chọn bao giờ (kể cả máy tìm kiếm): luôn giữ nguyên, nên mỗi địa chỉ vẫn mở đúng ngôn ngữ của nó.
 * - Đi từ chính trang này (`same-origin`: mở thẻ mới từ nút VI / EN, gửi biểu mẫu, dữ liệu của router): địa chỉ là ý muốn của người dùng.
 */
export function duongDaChon(yc: { method: string; pathname: string; chon: string | null | undefined; dest: string | null; site: string | null }): string | null {
  if (yc.method !== "GET" || yc.dest !== "document" || yc.site === "same-origin") return null;
  if (!isLocale(yc.chon ?? undefined) || yc.chon === ngonNguCuaDuong(yc.pathname)) return null;
  return doiDuong(yc.pathname, yc.chon as Locale);
}
