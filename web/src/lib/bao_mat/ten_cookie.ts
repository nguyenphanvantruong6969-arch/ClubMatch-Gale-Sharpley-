// AV1 (ASVS 3.3.1, 3.3.3): cookie của ta mang tiền tố `__Host-` khi trang chạy https. Trên http (máy dev, CI) trình duyệt
// không nhận tiền tố đó, nên giữ tên cũ. Đọc: tên mới trước, tên cũ sau, để không ai mất lựa chọn đã lưu.

export const TIEN_TO = "__Host-";
export const tenCookie = (goc: string, https: boolean) => (https ? `${TIEN_TO}${goc}` : goc);

/** Giá trị trong chuỗi `document.cookie` (hoặc header Cookie). */
export function docChuoiCookie(cookie: string | null | undefined, goc: string): string | undefined {
  for (const ten of [`${TIEN_TO}${goc}`, goc]) {
    const m = new RegExp(`(?:^|;\\s*)${ten}=([^;]*)`).exec(cookie ?? "");
    if (m) return m[1];
  }
  return undefined;
}

/** Như trên, cho kho cookie ở máy chủ (`cookies()`, `request.cookies`). */
export const docCookieMay = (jar: { get(ten: string): { value: string } | undefined }, goc: string): string | undefined =>
  (jar.get(`${TIEN_TO}${goc}`) ?? jar.get(goc))?.value;
