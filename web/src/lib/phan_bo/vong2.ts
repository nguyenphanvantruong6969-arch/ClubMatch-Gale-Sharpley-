import type { Kq, Rest } from "@/lib/db/rest";

/**
 * BS2: vòng 2 cho học sinh chưa có CLB. Khớp bảng `round2_window`, `round2_preference` và các hàm `mo_vong_2`, `dong_vong_2`,
 * `vong2_cua_toi`, `gui_nguyen_vong_vong2` trong migration `20261215110000_bs2_vong_2.sql`.
 * Chỗ vòng 1 cố định; vòng 2 chỉ xếp vào chỗ TRỐNG. Độ ưu tiên không dùng kết quả vòng 1 hay hạng nguyện vọng.
 */
export const TOI_DA_NGUYEN_VONG_VONG2 = 5;
export const GIAI_DOAN_VONG2 = ["PUBLISHED", "APPEAL"] as const;
/** T1-5 "Cơ hội thứ hai": phạm vi doi_clb chỉ ở pha MONITORING, ngày 14-18 sau công bố (SQL `app.co_hoi_2_moc`). */
export const GIAI_DOAN_DOI_CLB = ["MONITORING"] as const;
export type PhamViVong2 = "chua_co_cho" | "doi_clb";
export const PHAM_VI_VONG2: readonly PhamViVong2[] = ["chua_co_cho", "doi_clb"];
export const laPhamVi = (x: unknown): x is PhamViVong2 => typeof x === "string" && (PHAM_VI_VONG2 as readonly string[]).includes(x);
export type TrangThaiVong2 = "mo" | "dong" | "cong_bo";

/** T1-5 doi_clb: danh sách không giới hạn 5 (giới hạn thật là số CLB mở trong buổi); SQL nhận tối đa 100. */
export const TOI_DA_DOI_CLB = 100;
/** Trần số em rời mỗi CLB điền sẵn ở biểu mẫu mở doi_clb (admin sửa được; để trống = không trần). */
export const TRAN_ROI_MAC_DINH = 3;

export type ClbChonDuoc = { id: string; name: string; type: string };
/** clb_hien_tai: chỉ doi_clb (CLB em đang học ở buổi đó; null = em bị nhả do vắng). */
export type NgayVong2 = { day_id: string; label: string; clb: ClbChonDuoc[]; da_chon: string[]; clb_hien_tai?: { id: string; name: string } | null };
export type Vong2CuaToi = {
  trang_thai: TrangThaiVong2; het_han: string | null; toi_da: number | null; dang_mo: boolean; ngay: NgayVong2[];
  pham_vi?: PhamViVong2; da_doi?: boolean;
};

/** Tham số phạm vi chỉ gửi khi khác mặc định, để lời gọi của BS2 giữ nguyên. */
const pv = (phamVi: PhamViVong2) => (phamVi === "chua_co_cho" ? {} : { p_pham_vi: phamVi });

/** null = trường chưa mở vòng 2 / doi_clb (hoặc em không thuộc trường). */
export const docVong2CuaToi = (rest: Rest, termId: string, phamVi: PhamViVong2 = "chua_co_cho"): Promise<Kq<Vong2CuaToi | null>> =>
  rest.rpc<Vong2CuaToi | null>("vong2_cua_toi", { p_term: termId, ...pv(phamVi) });

export const guiVong2 = (rest: Rest, termId: string, dayId: string, clubs: string[], phamVi: PhamViVong2 = "chua_co_cho") =>
  rest.rpc<{ da_chon: string[] }>("gui_nguyen_vong_vong2", { p_term: termId, p_day: dayId, p_clubs: clubs, ...pv(phamVi) });

export const moVong2 = (rest: Rest, termId: string, hetHan: string | null,
  doi?: { choVang: boolean; tranRoi: number | null }) =>
  rest.rpc<{ hoc_sinh: number; clb_con_cho: number; base_run_id: string }>("mo_vong_2", doi
    ? { p_term: termId, p_het_han: hetHan, p_pham_vi: "doi_clb", p_cho_vang: doi.choVang, p_tran_roi: doi.tranRoi }
    : { p_term: termId, p_het_han: hetHan });
export const dongVong2 = (rest: Rest, termId: string, phamVi: PhamViVong2 = "chua_co_cho") =>
  rest.rpc<{ da_nop: number }>("dong_vong_2", { p_term: termId, ...pv(phamVi) });

/** Gom các ô chọn theo thứ tự (Top 1..n): bỏ ô trống, giữ thứ tự, KHÔNG gộp trùng (SQL từ chối trùng để em biết mình chọn sai). */
export function gomDanhSach(giaTri: readonly string[], uuid: RegExp, toiDa: number = TOI_DA_NGUYEN_VONG_VONG2): string[] | null {
  const ds = giaTri.map((x) => x.trim()).filter((x) => x !== "");
  if (ds.length > toiDa || ds.some((x) => !uuid.test(x))) return null;
  return ds;
}

/** Trần rời CLB từ ô số của admin: trống = không trần; số nguyên 1..999; khác -> "sai". */
export function tranTuForm(v: string): number | null | "sai" {
  if (v.trim() === "") return null;
  if (!/^\d{1,3}$/.test(v.trim())) return "sai";
  const n = Number(v.trim());
  return n >= 1 ? n : "sai";
}

export type TongQuanVong2 = {
  cua: {
    trang_thai: TrangThaiVong2; het_han: string | null; run_id: string | null; published_at: string | null; opened_at: string;
    cho_vang?: boolean; tran_roi_clb?: number | null;
  } | null;
  hoc_sinh: number;
  da_nop: number;
  /** doi_clb: CLB tự do có con_lai/suc_chua null; co_nguoi_cho = CLB đóng vì còn người chờ C6. */
  clb: {
    club_id: string; name: string; day_id: string; suc_chua: number | null; dang_giu: number; loi_moi_mo: number; con_lai: number | null;
    loai?: string; co_nguoi_cho?: boolean; min_members?: number | null;
  }[];
  /** doi_clb: mốc công bố, mở (+14 ngày), đóng (+18), khảo sát BS1 mở (+21). */
  moc?: { cong_bo: string | null; mo: string | null; dong: string | null; khao_sat_mo: string | null } | null;
  pham_vi?: PhamViVong2;
};
export const docTongQuanVong2 = (rest: Rest, termId: string, phamVi: PhamViVong2 = "chua_co_cho") =>
  rest.rpc<TongQuanVong2>("vong2_tong_quan", { p_term: termId, ...pv(phamVi) });

export type KetQuaVong2Cua = { day_id: string; club_id: string | null; rank: number | null; reason: string; club_name?: string | null };
export const docKetQuaVong2CuaToi = (rest: Rest, termId: string, phamVi: PhamViVong2 = "chua_co_cho") =>
  rest.rpc<KetQuaVong2Cua[]>("vong2_ket_qua_cua_toi", { p_term: termId, ...pv(phamVi) });
