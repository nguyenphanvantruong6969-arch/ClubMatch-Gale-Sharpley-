import type { MucThongBao } from "./du_lieu";

/**
 * PM3 (Truong, 2026-12-25, mẫu «Notification / Alert Layout»: việc quan trọng phải thấy ngay): chia hộp thông báo thành ba nhóm.
 * «Quan trọng» chỉ gồm thông báo CHƯA ĐỌC mà bỏ lỡ thì mất chỗ, lỡ hạn hoặc mất an toàn tài khoản, và chỉ khi còn trong thời hạn của nó:
 * lời mời 48 giờ của hôm kia không còn là việc gấp. Không đoán người dùng đã trả lời hay chưa.
 */
const GIO = 3_600_000;
/** Loại quan trọng → còn quan trọng trong bao nhiêu giờ từ lúc gửi. */
const HAN_GIO: Readonly<Record<string, number>> = {
  nhac_han_6h: 6, nhac_han_48h: 48, moi_vao_clb: 48,
  vang_canh_bao: Infinity, phu_huynh_lien_ket: Infinity, dang_nhap_thiet_bi_moi: Infinity, cach_dang_nhap_moi: Infinity, cap_lai_ma: Infinity,
  passkey_them: Infinity, passkey_go: Infinity, passkey_ma: Infinity, passkey_ma_dang_ky: Infinity, passkey_dat_lai: Infinity,
};
export type NhomThongBao = "quanTrong" | "homNay" | "truocDo";

const ngayVn = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" });

export function nhomCua(m: Pick<MucThongBao, "kind" | "read_at" | "created_at">, bayGio: number): NhomThongBao {
  const luc = Date.parse(m.created_at);
  if (!m.read_at && Object.hasOwn(HAN_GIO, m.kind) && bayGio - luc < HAN_GIO[m.kind] * GIO) return "quanTrong";
  return ngayVn.format(luc) === ngayVn.format(bayGio) ? "homNay" : "truocDo";
}

/** Các nhóm có nội dung, theo thứ tự hiện; trong nhóm giữ thứ tự của máy chủ (mới nhất trước). */
export function chiaNhom<T extends Pick<MucThongBao, "kind" | "read_at" | "created_at">>(muc: readonly T[], bayGio: number): { nhom: NhomThongBao; muc: T[] }[] {
  return (["quanTrong", "homNay", "truocDo"] as const)
    .map((nhom) => ({ nhom, muc: muc.filter((m) => nhomCua(m, bayGio) === nhom) }))
    .filter((g) => g.muc.length > 0);
}

/** Chỗ giữ cho tên học kỳ khi cắt câu: tên do trường đặt có thể có dấu chấm («HK1. 2026»). */
const GIU = "\u0001";
/** NC1: chỗ giữ cho tên đợt nghỉ, cũng do trường đặt. */
const GIU_TEN = "\u0002";
/** Tách câu đầu (việc gì đã xảy ra) khỏi phần còn lại (cần làm gì) để câu đầu đậm hơn. Không bỏ chữ nào. */
export function tachCau(cau: (hocKy: string, ten: string) => string, hocKy: string, ten = ""): { dau: string; sau: string } {
  const s = cau(GIU, GIU_TEN);
  const m = /[.!?]\s+/.exec(s);
  const i = m ? m.index + 1 : s.length;
  const tra = (x: string) => x.replaceAll(GIU, () => hocKy).replaceAll(GIU_TEN, () => ten).trim();
  return { dau: tra(s.slice(0, i)), sau: tra(s.slice(i)) };
}
