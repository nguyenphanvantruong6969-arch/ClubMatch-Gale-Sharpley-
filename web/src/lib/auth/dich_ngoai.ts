// AV1 (ASVS 3.7.2): đăng nhập ngoài tự chuyển trình duyệt tới địa chỉ do dịch vụ trả về; chỉ đi nếu tên máy nằm trong danh sách.
const NHA_CUNG_CAP = ["accounts.google.com", "login.microsoftonline.com"];

/** `goc`: địa chỉ Neon Auth của dự án (tên máy của nó cũng được, vì dịch vụ có thể tự làm bước chuyển). */
export function dichDangNhapHopLe(url: string, goc?: string): boolean {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || u.username || u.password) return false;
    return NHA_CUNG_CAP.includes(u.host) || (!!goc && u.host === new URL(goc).host);
  } catch {
    return false;
  }
}
