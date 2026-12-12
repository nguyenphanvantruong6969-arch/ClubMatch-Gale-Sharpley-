/**
 * A5: phiên bản các văn bản người dùng phải đồng ý. Đổi phiên bản = mọi người được hỏi lại một lần ở trang /dong-y.
 * Cả ba văn bản hiện là BẢN NHÁP chờ cố vấn pháp lý; phiên bản có hậu tố `-draft` để bản ghi đồng ý cũng nói rõ điều đó.
 */
export const PHIEN_BAN_DIEU_KHOAN = "2026-12-draft";
export const PHIEN_BAN_QUYEN_RIENG_TU = "2026-12-draft";
/** Thỏa thuận xử lý dữ liệu giữa trường và ClubMatch (trường ký một lần, admin ký thay mặt). */
export const PHIEN_BAN_THOA_THUAN_DU_LIEU = "2026-12-draft";

export type LoaiDongY = "tos" | "privacy";
export const CAN_DONG_Y: Record<LoaiDongY, string> = { tos: PHIEN_BAN_DIEU_KHOAN, privacy: PHIEN_BAN_QUYEN_RIENG_TU };

/** Những văn bản người dùng CHƯA đồng ý ở phiên bản hiện tại (theo thứ tự cố định). Hàm thuần. */
export function thieuDongY(daCo: ReadonlyArray<{ kind: string; version: string }>): LoaiDongY[] {
  return (Object.keys(CAN_DONG_Y) as LoaiDongY[]).filter((k) => !daCo.some((r) => r.kind === k && r.version === CAN_DONG_Y[k]));
}

/** Truy vấn Data API: các bản ghi đồng ý tos/privacy của chính người dùng (RLS chỉ cho xem của mình, admin, PA). */
export const truyVanDongY = (uid: string) => `select=kind,version&user_id=eq.${uid}&kind=in.(tos,privacy)`;
