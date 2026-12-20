/** LT3: bản xuất nghiên cứu đã khử định danh (hàm SQL `xuat_nghien_cuu` quyết quyền và khử định danh). */
import type { Rest } from "@/lib/db/rest";

export interface BanXuatNghienCuu {
  phien_ban: number;
  tao_luc: string;
  nguong_nhom: number;
  hoc_ky: { giai_doan: string; so_hoc_sinh_nop_phieu: number; co_ket_qua: boolean };
  clb: Array<{ nhan: string; buoi: string }>;
  nguyen_vong: Array<{ hs: string; buoi: string; nv: number; clb: string }>;
  ket_qua: Array<{ hs: string; buoi: string; clb: string | null; nv: number | null; tang: string | null; vong: number | null; so_boc_tham: number | null }>;
  khao_sat: Array<{ clb: string; n: number; hai_long_tb: number; ty_le_chon_lai: number }>;
  phan_hoi: { n: number; hai_long_tb: number; hieu_tb: number; cong_bang_tb: number } | null;
  khieu_nai: Record<string, number>;
}

export const docBanXuat = (rest: Rest, term: string) => rest.rpc<BanXuatNghienCuu>("xuat_nghien_cuu", { p_term: term });

/** Tên tệp không chứa tên trường hay tên học kỳ (chỉ 8 ký tự đầu id học kỳ và ngày xuất). */
export function tenTepNghienCuu(term: string, ngay: Date = new Date()): string {
  return `nghien_cuu_${term.slice(0, 8)}_${ngay.toISOString().slice(0, 10)}.json`;
}
