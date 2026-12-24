/** Điền `{tên}` trong câu lỗi lấy nguyên văn (`t.raw`) bằng tham số máy chủ trả về; thiếu tham số thì giữ nguyên. */
export function dienThamSo(cau: string, params: Record<string, string | number> = {}): string {
  return cau.replace(/\{(\w+)\}/g, (goc, k: string) => (k in params ? String(params[k]) : goc));
}
