// PX2 + PX2-FIX2: lựa chọn giao diện SÁNG / ĐÊM. Lưu trong cookie `cm_theme` (không phải dữ liệu cá nhân, không gửi đi đâu).
// Chỉ có hai chế độ. Không có cookie = SÁNG (mặc định); không còn "theo hệ thống".

import { docChuoiCookie, tenCookie } from "../bao_mat/ten_cookie";

export const CHE_DO = ["light", "dark"] as const;
export type CheDo = (typeof CHE_DO)[number];
export const MAC_DINH: CheDo = "light";
export const TEN_COOKIE = "cm_theme";
export const DONG_CHE_DO = `${TEN_COOKIE}=`;
/** Màu thanh địa chỉ của trình duyệt (theme-color) theo chế độ; khớp --c-surface của từng bộ token. */
export const MAU_THANH: Record<CheDo, string> = { light: "#f8f7f5", dark: "#161312" };
/** Thời gian chuyển mượt (ms); khớp `.doi-giao-dien` trong globals.css. */
export const THOI_GIAN_CHUYEN = 350;

/** Đọc chế độ từ chuỗi `document.cookie` (hoặc header Cookie). Giá trị lạ hoặc thiếu → sáng. */
export function docCheDo(cookie: string | null | undefined): CheDo {
  return docChuoiCookie(cookie, TEN_COOKIE) === "dark" ? "dark" : MAC_DINH;
}

/** Chuỗi cookie để ghi (1 năm, cùng site). */
export function ghiCheDo(che: CheDo, https = false): string {
  return `${tenCookie(TEN_COOKIE, https)}=${che}; Path=/; Max-Age=31536000; SameSite=Lax${https ? "; Secure" : ""}`;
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

/** Chỉ gọi trong trình duyệt: đặt `data-theme` và màu thanh địa chỉ, không ghi cookie, không hiệu ứng. */
export function apCheDo(che: CheDo) {
  document.documentElement.dataset.theme = che;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", MAU_THANH[che]);
}

let hen: ReturnType<typeof setTimeout> | undefined;
let luot = 0;

/**
 * Chỉ gọi trong trình duyệt: ghi cookie, đặt `data-theme` và màu thanh địa chỉ, báo cho các nút đang hiện.
 * PX23: trình duyệt chụp trang cũ và trang mới, rồi giao diện mới lan ra thành hình tròn từ `tam` (nút vừa bấm; không có thì góc trên
 * bên phải). Chỉ một hình chạy nên mượt dù trang có hàng nghìn phần tử. Trình duyệt chưa hỗ trợ: đổi màu dần bằng lớp `doi-giao-dien`.
 * Người chọn "giảm chuyển động" thì đổi ngay.
 */
export function datCheDo(che: CheDo, tam?: { x: number; y: number }) {
  const goc = document.documentElement;
  const dat = () => {
    document.cookie = ghiCheDo(che, window.location.protocol === "https:");
    apCheDo(che);
    nguoiNghe.forEach((f) => f());
  };
  if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return dat();
  if (typeof document.startViewTransition === "function") {
    const n = ++luot;
    goc.style.setProperty("--lan-x", `${tam?.x ?? window.innerWidth}px`);
    goc.style.setProperty("--lan-y", `${tam?.y ?? 0}px`);
    goc.classList.add("doi-che");
    // Bấm liên tiếp: lượt cũ bị bỏ qua, chỉ lượt cuối gỡ lớp.
    const xong = () => { if (n === luot) goc.classList.remove("doi-che"); };
    document.startViewTransition(dat).finished.then(xong, xong);
    return;
  }
  goc.classList.add("doi-giao-dien");
  clearTimeout(hen);
  hen = setTimeout(() => goc.classList.remove("doi-giao-dien"), THOI_GIAN_CHUYEN + 50);
  dat();
}
