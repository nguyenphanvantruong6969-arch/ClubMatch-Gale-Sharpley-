// NN1: đổi ngôn ngữ ngay trên trang đang mở. Chỉ gọi trong trình duyệt.
import type { Locale } from "@/i18n/config";
import { doiDuong } from "./duong";
import { xemTruoc } from "./muot";
import { ghiNgonNgu } from "./nho";

/** Cùng một trang, cùng tham số và neo, ở ngôn ngữ `l`. */
export const diaChiMoi = (l: Locale, o: { pathname: string; search: string; hash: string } = window.location): string =>
  `${doiDuong(o.pathname, l)}${o.search}${o.hash}`;

/**
 * Nhớ lựa chọn rồi thay địa chỉ TẠI CHỖ (không thêm bước vào lịch sử: đổi ngôn ngữ không phải là sang trang khác, nên nút Quay lại
 * vẫn về trang trước). Chữ mới hiện ngay từ chữ có sẵn trên trang (`xemTruoc`); `GiuNgonNgu` thấy địa chỉ và chữ lệch nhau thì lấy phần của máy chủ.
 */
export function doiNgonNgu(l: Locale) {
  document.cookie = ghiNgonNgu(l, window.location.protocol === "https:");
  window.history.replaceState(null, "", diaChiMoi(l));
  xemTruoc(l);
}
