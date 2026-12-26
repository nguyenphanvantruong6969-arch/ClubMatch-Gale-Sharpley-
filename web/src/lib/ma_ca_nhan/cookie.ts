/** Cookie nhận ra thiết bị đã từng vào bằng mã (chỉ một số ngẫu nhiên; để báo "đăng nhập từ thiết bị mới"). */
export const COOKIE_THIET_BI = "cm_tb";
/** MD5: cờ ngắn hạn (1 giờ) để cổng gợi ý gắn Google/passkey sau lần đầu vào bằng một mã. */
export const COOKIE_GOI_Y_GAN = "cm_goi_y_gan";
/** MD4: cờ "vừa vào bằng mã" cho phễu PostHog (JS đọc được; chỉ chứa "1", sống 10 phút). */
export const COOKIE_SU_KIEN_VAO = "cm_su_kien_vao";
/** MD5: lỗi gắn Google vừa xảy ra (chỉ mã lỗi, sống 2 phút) để gợi ý hiện lời giải thích; cổng học sinh không có flash. */
export const COOKIE_GAN_LOI = "cm_gan_loi";
export const LOI_GAN = ["gan_chua_san_sang", "gan_that_bai", "gan_khong_khop"] as const;
