import type { Kq, Rest } from "@/lib/db/rest";

/**
 * D5: phụ huynh xem kết quả của con. Học sinh tạo mã liên kết 8 ký tự (hạn 7 ngày, dùng một lần, tối đa 5 mã còn hiệu lực);
 * phụ huynh nhập mã và đồng ý (bắt buộc khi con dưới 18 tuổi) thì thấy CLB và số buổi có mặt của con, chỉ đọc.
 * Mọi kiểm tra quyền nằm trong hàm SQL; RLS chỉ cho học sinh thấy mã của mình.
 */
export const BANG_KY_TU = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const MA = /^[A-HJ-NP-Z2-9]{8}$/;

/** Chuẩn hoá mã phụ huynh gõ tay: bỏ khoảng trắng và gạch, viết hoa. Sai dạng thì trả null. */
export function chuanHoaMaPhuHuynh(tho: string): string | null {
  const ma = tho.replace(/[\s-]/g, "").toUpperCase();
  return MA.test(ma) ? ma : null;
}

/** Hiển thị mã thành hai cụm 4 ký tự cho dễ đọc qua điện thoại: ABCD-EFGH. */
export function hienMa(ma: string): string {
  return ma.length === 8 ? `${ma.slice(0, 4)}-${ma.slice(4)}` : ma;
}

export type MaLienKet = { id: string; ma: string; het_han: string };
export type PhuHuynhDaLienKet = { user_id: string; ten: string; email: string; tu: string | null };
export type PhuHuynhCuaEm = { ma: MaLienKet[]; phu_huynh: PhuHuynhDaLienKet[] };

export type BuoiCuaCon = { label: string; club_name: string | null; rank: number | null; co_mat: number; vang: number; vang_phep: number };
export type HocKyCuaCon = { id: string; name: string; phase: string; buoi: BuoiCuaCon[] };
export type Con = { student_user_id: string; ten: string; lop: string; org: { name: string; slug: string }; hoc_ky: HocKyCuaCon | null };

export function docPhuHuynhCuaEm(rest: Rest, org: string): Promise<Kq<PhuHuynhCuaEm>> {
  return rest.rpc<PhuHuynhCuaEm>("phu_huynh_cua_em", { p_org: org });
}

export function taoMa(rest: Rest, org: string): Promise<Kq<{ id: string; ma: string; het_han: string }>> {
  return rest.rpc("tao_ma_phu_huynh", { p_org: org });
}

export function huyMa(rest: Rest, id: string): Promise<Kq<unknown>> {
  return rest.rpc("huy_ma_phu_huynh", { p_id: id });
}

export function lienKet(rest: Rest, ma: string, dongY: boolean): Promise<Kq<{ org: string; con_duoi_18: boolean }>> {
  return rest.rpc("lien_ket_phu_huynh", { p_ma: ma, p_dong_y: dongY });
}

export function boLienKet(rest: Rest, phuHuynh: string, hocSinh: string): Promise<Kq<unknown>> {
  return rest.rpc("bo_lien_ket_phu_huynh", { p_parent: phuHuynh, p_student: hocSinh });
}

export function docCon(rest: Rest): Promise<Kq<Con[]>> {
  return rest.rpc<Con[]>("con_cua_toi", {});
}

/** Nhãn của một buổi cho phụ huynh: nguyện vọng mấy, CLB Tự do (có CLB mà không có hạng) hay chưa có chỗ. */
export type TrangThaiBuoi = { loai: "nv"; nv: number } | { loai: "tuDo" } | { loai: "chuaCo" };
export function trangThaiBuoi(b: Pick<BuoiCuaCon, "club_name" | "rank">): TrangThaiBuoi {
  if (!b.club_name) return { loai: "chuaCo" };
  return b.rank && b.rank > 0 ? { loai: "nv", nv: b.rank } : { loai: "tuDo" };
}
