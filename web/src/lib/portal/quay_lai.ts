/** LG5: đường của cổng được phép quay lại sau đăng nhập. Chỉ đường trong site, thuộc ba cổng; còn lại bỏ. */
const DUONG = /^(\/en)?\/[sta]\/[a-z0-9][a-z0-9-]{1,62}(\/[A-Za-z0-9-]+)*$/;

export function duongQuayLai(v: unknown): string | null {
  return typeof v === "string" && v.length <= 200 && DUONG.test(v) ? v : null;
}
