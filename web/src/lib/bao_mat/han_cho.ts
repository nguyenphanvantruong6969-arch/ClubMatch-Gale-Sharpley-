// AV1 (ASVS 13.1.3): thời gian chờ của các lời gọi ra ngoài, tính bằng mili-giây (docs/bao_mat/KET_NOI_VA_TAI_NGUYEN.md).
export const HAN_CHO_MS = {
  /** Turnstile và đổi token với Neon Auth: người dùng đang đợi. */
  xacThuc: 10_000,
  /** Hàm xuất Sổ nhập (hàm Python chạy tối đa 30 giây). */
  xuatSoNhap: 28_000,
} as const;
