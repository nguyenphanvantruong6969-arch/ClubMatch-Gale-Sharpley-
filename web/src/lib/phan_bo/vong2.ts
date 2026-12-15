import type { Kq, Rest } from "@/lib/db/rest";

/**
 * BS2: vòng 2 cho học sinh chưa có CLB. Khớp bảng `round2_window`, `round2_preference` và các hàm `mo_vong_2`, `dong_vong_2`,
 * `vong2_cua_toi`, `gui_nguyen_vong_vong2` trong migration `20261215110000_bs2_vong_2.sql`.
 * Chỗ vòng 1 cố định; vòng 2 chỉ xếp vào chỗ TRỐNG. Độ ưu tiên không dùng kết quả vòng 1 hay hạng nguyện vọng.
 */
export const TOI_DA_NGUYEN_VONG_VONG2 = 5;
export const GIAI_DOAN_VONG2 = ["PUBLISHED", "APPEAL"] as const;
export type TrangThaiVong2 = "mo" | "dong" | "cong_bo";

export type ClbChonDuoc = { id: string; name: string; type: string };
export type NgayVong2 = { day_id: string; label: string; clb: ClbChonDuoc[]; da_chon: string[] };
export type Vong2CuaToi = { trang_thai: TrangThaiVong2; het_han: string | null; toi_da: number; dang_mo: boolean; ngay: NgayVong2[] };

/** null = trường chưa mở vòng 2 (hoặc em không thuộc trường). */
export const docVong2CuaToi = (rest: Rest, termId: string): Promise<Kq<Vong2CuaToi | null>> =>
  rest.rpc<Vong2CuaToi | null>("vong2_cua_toi", { p_term: termId });

export const guiVong2 = (rest: Rest, termId: string, dayId: string, clubs: string[]) =>
  rest.rpc<{ da_chon: string[] }>("gui_nguyen_vong_vong2", { p_term: termId, p_day: dayId, p_clubs: clubs });

export const moVong2 = (rest: Rest, termId: string, hetHan: string | null) =>
  rest.rpc<{ hoc_sinh: number; clb_con_cho: number; base_run_id: string }>("mo_vong_2", { p_term: termId, p_het_han: hetHan });
export const dongVong2 = (rest: Rest, termId: string) => rest.rpc<{ da_nop: number }>("dong_vong_2", { p_term: termId });

/** Gom các ô chọn theo thứ tự (Top 1..5): bỏ ô trống, giữ thứ tự, KHÔNG gộp trùng (SQL từ chối trùng để em biết mình chọn sai). */
export function gomDanhSach(giaTri: readonly string[], uuid: RegExp): string[] | null {
  const ds = giaTri.map((x) => x.trim()).filter((x) => x !== "");
  if (ds.length > TOI_DA_NGUYEN_VONG_VONG2 || ds.some((x) => !uuid.test(x))) return null;
  return ds;
}
