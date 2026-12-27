// AV1 (ASVS 13.1.3): thời gian chờ của các lời gọi ra ngoài, tính bằng mili-giây (docs/bao_mat/KET_NOI_VA_TAI_NGUYEN.md).
export const HAN_CHO_MS = {
  /** Turnstile và đổi token với Neon Auth: người dùng đang đợi. */
  xacThuc: 10_000,
  /** Hàm xuất Sổ nhập (hàm Python chạy tối đa 30 giây). */
  xuatSoNhap: 28_000,
  /** Data API và Postgres qua HTTP. */
  duLieu: 30_000,
  /** Hỏi thông tin và đọc đầu tệp ở kho (không áp cho luồng phát lại video). */
  kho: 15_000,
} as const;
