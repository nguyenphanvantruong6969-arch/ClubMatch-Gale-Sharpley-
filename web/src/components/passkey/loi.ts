/** Máy chủ báo trang đang cũ (bằng chứng hết hạn, khoá đã đổi ở nơi khác): đọc lại để hiện đúng nút. */
export const TRANG_CU = ["pk_can_xac_nhan", "pk_khong_tim_thay", "pk_chua_co_khoa"];

/** Lỗi của trình duyệt khi người dùng đóng hộp thoại, hoặc thiết bị đã có khoá. */
class LoiHop extends Error {
  constructor(readonly goc: unknown) {
    super();
  }
}
export const trongHop = <T,>(p: Promise<T>): Promise<T> => p.catch((e) => Promise.reject(new LoiHop(e)));
export const maLoi = (loi: unknown): string => {
  // Không phải từ hộp passkey thì là mạng hoặc máy chủ.
  if (!(loi instanceof LoiHop)) return "khong_ket_noi";
  const e = loi.goc;
  const n = (e as { name?: string } | null)?.name;
  return n === "NotAllowedError" || n === "AbortError" ? "pk_dong_hop" : n === "InvalidStateError" ? "pk_khoa_da_co" : "pk_trinh_duyet";
};

