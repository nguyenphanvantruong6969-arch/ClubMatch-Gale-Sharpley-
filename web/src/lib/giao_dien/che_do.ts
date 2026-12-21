// PX2 + PX2-FIX2: lựa chọn giao diện SÁNG / ĐÊM. Lưu trong cookie `cm_theme` (không phải dữ liệu cá nhân, không gửi đi đâu).
// Chỉ có hai chế độ. Không có cookie = SÁNG (mặc định); không còn "theo hệ thống".

export const CHE_DO = ["light", "dark"] as const;
export type CheDo = (typeof CHE_DO)[number];
export const MAC_DINH: CheDo = "light";
export const TEN_COOKIE = "cm_theme";
export const DONG_CHE_DO = `${TEN_COOKIE}=`;
/** Màu thanh địa chỉ của trình duyệt (theme-color) theo chế độ; khớp --c-paper của từng bộ token. */
export const MAU_THANH: Record<CheDo, string> = { light: "#f9f5f0", dark: "#1b1613" };
/** Thời gian chuyển mượt (ms); khớp `.doi-giao-dien` trong globals.css. */
export const THOI_GIAN_CHUYEN = 350;

/** Đọc chế độ từ chuỗi `document.cookie` (hoặc header Cookie). Giá trị lạ hoặc thiếu → sáng. */
export function docCheDo(cookie: string | null | undefined): CheDo {
  const m = new RegExp(`(?:^|;\\s*)${TEN_COOKIE}=([^;]*)`).exec(cookie ?? "");
  return m && m[1] === "dark" ? "dark" : MAC_DINH;
}

/** Chuỗi cookie để ghi (1 năm, cùng site). */
export function ghiCheDo(che: CheDo): string {
  return `${TEN_COOKIE}=${che}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

/** Giá trị cookie (hoặc undefined) → chế độ. Dùng ở máy chủ (`cookies().get`). Giá trị lạ → sáng. */
export function cheDoTuCookie(v: string | undefined | null): CheDo {
  return v === "dark" ? "dark" : MAC_DINH;
}

const nguoiNghe = new Set<() => void>();
/** Đăng ký nhận tin khi chế độ đổi (cho `useSyncExternalStore`). */
export function dangKyCheDo(cb: () => void) {
  nguoiNghe.add(cb);
  return () => void nguoiNghe.delete(cb);
}

export function cheDoTiep(che: CheDo): CheDo {
  return che === "light" ? "dark" : "light";
}

let hen: ReturnType<typeof setTimeout> | undefined;

/**
 * Chỉ gọi trong trình duyệt: ghi cookie, đặt `data-theme` và màu thanh địa chỉ, báo cho các nút đang hiện.
 * Chuyển MƯỢT: bật lớp `doi-giao-dien` trên <html> trong lúc đổi để mọi màu nền, chữ, viền chạy chuyển (CSS);
 * người chọn "giảm chuyển động" thì đổi ngay. Lớp chỉ tồn tại trong lúc đổi, nên không làm chậm hiệu ứng rê chuột thường ngày.
 */
export function datCheDo(che: CheDo) {
  const goc = document.documentElement;
  const giam = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!giam) {
    goc.classList.add("doi-giao-dien");
    clearTimeout(hen);
    hen = setTimeout(() => goc.classList.remove("doi-giao-dien"), THOI_GIAN_CHUYEN + 50);
  }
  document.cookie = ghiCheDo(che);
  goc.dataset.theme = che;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", MAU_THANH[che]);
  nguoiNghe.forEach((f) => f());
}
