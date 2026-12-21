/** NF3: phần chạy ở trình duyệt của thông báo đẩy, tách hàm thuần để test. */
export type TrangThaiDay = "dang_kiem" | "khong_ho_tro" | "can_cai_ios" | "bi_chan" | "chua_bat" | "da_bat" | "chua_cau_hinh";

/** Khoá công khai VAPID (base64url) -> mảng byte cho pushManager.subscribe. */
export function khoaSangByte(b64: string): Uint8Array {
  const dem = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + dem).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/**
 * Trạng thái ban đầu theo khả năng của trình duyệt. iPhone / iPad chỉ nhận thông báo đẩy khi trang đã được thêm vào Màn hình
 * chính (chạy dạng ứng dụng, `standalone`).
 */
export function trangThaiDau(m: {
  coKhoa: boolean; coSw: boolean; coPush: boolean; quyen: string | null; ios: boolean; standalone: boolean;
}): TrangThaiDay {
  if (!m.coKhoa) return "chua_cau_hinh";
  if (m.ios && !m.standalone) return "can_cai_ios";
  if (!m.coSw || !m.coPush || m.quyen === null) return "khong_ho_tro";
  if (m.quyen === "denied") return "bi_chan";
  return "chua_bat";
}
