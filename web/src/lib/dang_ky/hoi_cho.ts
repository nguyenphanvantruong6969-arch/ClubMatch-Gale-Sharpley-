/**
 * UI11 (chịu tải gấp 10): bộ đếm chỗ được hàng trăm học sinh mở CÙNG LÚC (cả lớp vào phòng máy một giờ).
 * - Rải đều: mỗi lần hỏi chờ thêm ngẫu nhiên 0–40 % chu kỳ (không bao giờ NHANH hơn chu kỳ), nên các yêu cầu không dồn vào cùng một giây.
 * - Lùi dần: máy chủ trả lỗi tạm (429, 5xx) hoặc mất mạng thì đợi gấp đôi mỗi lần, tối đa 8 lần chu kỳ;
 *   thành công một lần là về lại chu kỳ thường. Lỗi khác (401, 400) thì dừng hỏi, không gọi lại vô ích.
 */
export const HE_SO_LECH = 0.4;
export const BOI_TOI_DA = 8;

/** Mili-giây tới lần hỏi tiếp. `ngauNhien` trong [0, 1) (Math.random ở trình duyệt; số cố định khi kiểm thử). */
export function khoangHoiTiep(chuKyMs: number, soLanLoiLienTiep: number, ngauNhien: number): number {
  const loi = Number.isFinite(soLanLoiLienTiep) ? Math.max(0, Math.floor(soLanLoiLienTiep)) : 0;
  const nn = Number.isFinite(ngauNhien) ? Math.min(Math.max(ngauNhien, 0), 1) : 0.5;
  const boi = Math.min(BOI_TOI_DA, 2 ** Math.min(loi, 10));
  const lech = 1 + nn * HE_SO_LECH;
  return Math.round(chuKyMs * boi * lech);
}

export type KetQuaHoi = "ok" | "tam" | "dung";

/** Phân loại phản hồi: `tam` = thử lại sau (lùi dần), `dung` = ngừng hỏi (chưa đăng nhập, yêu cầu sai). */
export function phanLoaiTraLoi(status: number | null): KetQuaHoi {
  if (status === null) return "tam"; // mất mạng
  if (status >= 200 && status < 300) return "ok";
  if (status === 429 || status === 408 || status >= 500) return "tam";
  return "dung";
}
