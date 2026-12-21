/** LT4: PA "mở khoá khẩn" một trường (lý do, tự đóng sau 1 giờ). Quyền nằm trong hàm SQL `mo_khoa_khan` / `dong_mo_khoa`. */
import type { Rest } from "@/lib/db/rest";

export const LY_DO_MO_KHOA = { min: 10, max: 500 } as const;

export interface MoKhoa { id: string; org_id: string; ly_do: string; mo_luc: string; het_luc: string; dong_luc: string | null }
export interface TruongNgan { id: string; name: string; slug: string }

/** Lý do mở khoá: bỏ khoảng trắng đầu cuối; ngắn / dài / có ký tự điều khiển thì null. */
export function chuanHoaLyDoMoKhoa(s: string): string | null {
  const t = s.trim();
  if (t.length < LY_DO_MO_KHOA.min || t.length > LY_DO_MO_KHOA.max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(t)) return null;
  return t;
}

export const conHieuLuc = (k: MoKhoa, bayGio: number = Date.now()) => k.dong_luc === null && new Date(k.het_luc).getTime() > bayGio;

/** Các lần mở của CHÍNH PA này (PA khác không đóng được khoá của nhau). */
export const docMoKhoa = (rest: Rest, uid: string) =>
  rest.select<MoKhoa>("mo_khoa_khan", `pa_user_id=eq.${uid}&select=id,org_id,ly_do,mo_luc,het_luc,dong_luc&order=mo_luc.desc&limit=20`);
export const docTruong = (rest: Rest) => rest.select<TruongNgan>("organization", "select=id,name,slug&order=name&limit=500");
export const moKhoa = (rest: Rest, org: string, lyDo: string) => rest.rpc<{ id: string; het_luc: string }>("mo_khoa_khan", { p_org: org, p_ly_do: lyDo });
export const dongMoKhoa = (rest: Rest, id: string) => rest.rpc<{ id: string }>("dong_mo_khoa", { p_id: id });
