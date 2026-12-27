// AV1 (ASVS 3.3.1): mọi cookie ở đây mang `__Host-` (đặt kèm Secure, Path=/). Tên trước đó còn được đọc và được xoá cùng.
import { TIEN_TO } from "@/lib/bao_mat/ten_cookie";

function ten(goc: string) {
  return `${TIEN_TO}${goc}`;
}
const tenCu = (t: string) => t.slice(TIEN_TO.length);

export const docCookieVao = (jar: { get(ten: string): { value: string } | undefined }, t: string): string | undefined =>
  (jar.get(t) ?? jar.get(tenCu(t)))?.value;

export function xoaCookieVao(jar: {
  set(ten: string, giaTri: string, o: { path: string; secure: boolean; maxAge: number }): unknown;
  delete(ten: string): unknown;
}, t: string): void {
  // Trình duyệt bỏ qua lệnh xoá cookie `__Host-` thiếu Secure, nên xoá bằng cách đặt hết hạn kèm Secure.
  jar.set(t, "", { path: "/", secure: true, maxAge: 0 });
  jar.delete(tenCu(t));
}

/** Cookie nhận ra thiết bị đã từng vào bằng mã (chỉ một số ngẫu nhiên; để báo "đăng nhập từ thiết bị mới"). */
export const COOKIE_THIET_BI = ten("cm_tb");
/**
 * MD5: bước gắn Google sau lần đầu vào bằng một mã: "1" (1 giờ) đang gợi ý; "cho" từ lúc sang Google; "xong" (2 phút) quay về đã gắn
 * được, để mời xem các phiên khác (AV2, ASVS 7.4.3).
 */
export const COOKIE_GOI_Y_GAN = ten("cm_goi_y_gan");
/** MD4: cờ "vừa vào bằng mã" cho phễu PostHog (JS đọc được; chỉ chứa "1", sống 10 phút). */
export const COOKIE_SU_KIEN_VAO = ten("cm_su_kien_vao");
/** MD5: lỗi gắn Google vừa xảy ra (chỉ mã lỗi, sống 2 phút) để gợi ý hiện lời giải thích; cổng học sinh không có flash. */
export const COOKIE_GAN_LOI = ten("cm_gan_loi");
export const LOI_GAN = ["gan_chua_san_sang", "gan_that_bai", "gan_khong_khop", "gan_can_dang_nhap_lai"] as const;
