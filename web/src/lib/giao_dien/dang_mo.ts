/**
 * PX28 (luật L1, L4): liên kết vừa bấm giữ nguyên lớp phủ cho tới khi trang sau hiện, để biết máy đã nhận cú bấm.
 * Chỉ đánh dấu cú bấm thật sự đưa trang hiện tại đi nơi khác: chuột trái, không phím phụ, cùng trang web, không mở thẻ mới,
 * không phải tệp tải về, không phải mỏ neo trong cùng trang.
 */
export type CuBam = { nut: number; phimPhu: boolean; dich: string; target: string; taiVe: boolean };

export function seChuyenTrang(b: CuBam, dang: string): boolean {
  if (b.nut !== 0 || b.phimPhu || b.taiVe || (b.target !== "" && b.target !== "_self")) return false;
  let u: URL, h: URL;
  try { u = new URL(b.dich); h = new URL(dang); } catch { return false; }
  return u.origin === h.origin && !u.pathname.startsWith("/api/") && u.pathname + u.search !== h.pathname + h.search;
}

/** Quá chừng này mà vẫn ở trang cũ thì bỏ dấu, để người dùng biết có thể bấm lại. */
export const CHO_TOI_DA = 10_000;
