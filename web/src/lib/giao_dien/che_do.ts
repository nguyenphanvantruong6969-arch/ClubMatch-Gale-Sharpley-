// PX2: lựa chọn giao diện sáng / đêm. Lưu trong cookie `cm_theme` (không phải dữ liệu cá nhân, không gửi đi đâu).
// Không có cookie = theo hệ thống (`prefers-color-scheme`).

export const CHE_DO = ["system", "light", "dark"] as const;
export type CheDo = (typeof CHE_DO)[number];
export const TEN_COOKIE = "cm_theme";
export const DONG_CHE_DO = `${TEN_COOKIE}=`;

/** Đọc chế độ từ chuỗi `document.cookie` (hoặc header Cookie). Giá trị lạ → theo hệ thống. */
export function docCheDo(cookie: string | null | undefined): CheDo {
  const m = new RegExp(`(?:^|;\\s*)${TEN_COOKIE}=([^;]*)`).exec(cookie ?? "");
  return m && (m[1] === "light" || m[1] === "dark") ? m[1] : "system";
}

/** Chuỗi cookie để ghi (1 năm, cùng site). `system` thì xoá cookie. */
export function ghiCheDo(che: CheDo): string {
  return che === "system"
    ? `${TEN_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`
    : `${TEN_COOKIE}=${che}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

/**
 * Tập lệnh chạy ĐỒNG BỘ trong <head>, trước khi vẽ: đặt `data-theme` từ cookie nên không nháy sáng → tối.
 * Không đọc cookie ở máy chủ để các trang giữ được bản tĩnh (nhanh, cache được).
 */
export const TAP_LENH_CHE_DO = `(function(){try{var m=document.cookie.match(/(?:^|;\\s*)${TEN_COOKIE}=(light|dark)/);if(m)document.documentElement.dataset.theme=m[1]}catch(e){}})()`;

const nguoiNghe = new Set<() => void>();
/** Đăng ký nhận tin khi chế độ đổi (cho `useSyncExternalStore`). */
export function dangKyCheDo(cb: () => void) {
  nguoiNghe.add(cb);
  return () => void nguoiNghe.delete(cb);
}

export function cheDoTiep(che: CheDo): CheDo {
  return CHE_DO[(CHE_DO.indexOf(che) + 1) % CHE_DO.length];
}

/** Chỉ gọi trong trình duyệt: ghi cookie, đặt `data-theme`, báo cho các nút đang hiện. */
export function datCheDo(che: CheDo) {
  document.cookie = ghiCheDo(che);
  if (che === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = che;
  nguoiNghe.forEach((f) => f());
}
