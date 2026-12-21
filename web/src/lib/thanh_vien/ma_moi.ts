/**
 * Mã mời trường (A7): 10 chữ/số. Thuần, dùng được cả ở máy chủ và trình duyệt (UX16: ô nhập mã).
 * Người dùng hay gõ chữ thường, thêm cách/gạch, hoặc dán nguyên đường dẫn `…/join?ma=XXXXXXXXXX` từ tin nhắn.
 */
export const DO_DAI_MA_MOI = 10;

/** Lấy phần mã từ đường dẫn nếu có, bỏ cách/gạch/chấm, viết hoa. Không kiểm độ dài. */
export function boMaMoi(vao: string): string {
  let s = String(vao ?? "");
  const m = s.match(/[?&#]ma=([^&#\s]*)/i);
  if (m) {
    try {
      s = decodeURIComponent(m[1]);
    } catch {
      s = m[1];
    }
  }
  return s.replace(/[\s\-_.]/g, "").toUpperCase();
}

/** Dạng chuẩn (10 chữ/số in hoa) hoặc null. */
export function chuanHoaMaMoi(s: string): string | null {
  const t = boMaMoi(s);
  return /^[A-Z0-9]{10}$/.test(t) ? t : null;
}

export type TrangThaiGo = "rong" | "dang_go" | "du" | "ky_tu_la" | "thua";

/** Trạng thái trong lúc gõ để báo ngay, trước khi gửi. */
export function trangThaiGo(vao: string): TrangThaiGo {
  const t = boMaMoi(vao);
  if (!t) return "rong";
  if (/[^A-Z0-9]/.test(t)) return "ky_tu_la";
  if (t.length < DO_DAI_MA_MOI) return "dang_go";
  return t.length === DO_DAI_MA_MOI ? "du" : "thua";
}

/** Hiển thị dễ đọc: hai nhóm năm ký tự. */
export function hienMaMoi(vao: string): string {
  const t = boMaMoi(vao);
  return t.length > 5 ? `${t.slice(0, 5)} ${t.slice(5)}` : t;
}
