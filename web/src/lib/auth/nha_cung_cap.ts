/**
 * DN1: danh sách cho phép của đăng nhập qua nhà cung cấp ngoài. Tên gửi sang Neon Auth CHỈ lấy từ đây, không bao giờ từ
 * dữ liệu của yêu cầu. Microsoft mặc định tắt, chỉ bật khi máy chủ đặt `AUTH_MICROSOFT_BAT=1` (sau khi đã cấu hình xong
 * trong Neon: docs/huong_dan/DANG_NHAP_MICROSOFT.md).
 */
export const NHA_CUNG_CAP = ["google", "microsoft"] as const;
export type NhaCungCap = (typeof NHA_CUNG_CAP)[number];

export function nhaDangBat(env: Record<string, string | undefined> = process.env): NhaCungCap[] {
  return NHA_CUNG_CAP.filter((n) => n !== "microsoft" || env.AUTH_MICROSOFT_BAT === "1");
}
