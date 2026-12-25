// NN1: đổi ngôn ngữ ngay trên trang đang mở. Chỉ gọi trong trình duyệt.
import type { Locale } from "@/i18n/config";
import { doiDuong } from "./duong";
import { ghiNgonNgu } from "./nho";

/** Cùng một trang, cùng tham số và neo, ở ngôn ngữ `l`. */
export const diaChiMoi = (l: Locale, o: { pathname: string; search: string; hash: string } = window.location): string =>
  `${doiDuong(o.pathname, l)}${o.search}${o.hash}`;

/**
 * Nhớ lựa chọn rồi thay địa chỉ TẠI CHỖ (không thêm bước vào lịch sử: đổi ngôn ngữ không phải là sang trang khác, nên nút Quay lại
 * vẫn về trang trước). Next không tải gì khi chỉ có địa chỉ đổi; `GiuNgonNgu` thấy địa chỉ và chữ lệch nhau thì lấy chữ mới.
 */
export function doiNgonNgu(l: Locale) {
  document.cookie = ghiNgonNgu(l);
  window.history.replaceState(null, "", diaChiMoi(l));
}
