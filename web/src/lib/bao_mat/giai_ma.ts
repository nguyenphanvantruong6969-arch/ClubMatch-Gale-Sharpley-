// AV1 (ASVS 1.1.1): một chỗ giải mã `%XX` cho chuỗi người dùng dán: đúng một lần, chuỗi hỏng thì giữ nguyên (không ném lỗi).
export function giaiMaMot(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
