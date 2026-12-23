import type { Kq, Rest } from "@/lib/db/rest";

/**
 * QL2: hồ sơ CLB qua các học kỳ và ghi chú bàn giao. Khớp các hàm `ho_so_clb`, `them_ban_giao`, `sua_ban_giao`,
 * `xoa_ban_giao`, `noi_ho_so_clb`, `tach_ho_so_clb` trong SQL. Không có tên hay mã học sinh.
 */
export const GHI_CHU_MAX = 1000;
export const O_GHI_CHU = ["viec_tot", "kho_khan", "goi_y"] as const;
export type OGhiChu = (typeof O_GHI_CHU)[number];
export const NHAN_O: Record<OGhiChu, "viecTot" | "khoKhan" | "goiY"> = { viec_tot: "viecTot", kho_khan: "khoKhan", goi_y: "goiY" };

export type KyHoSo = {
  club_id: string; term_id: string; term_name: string; phase: string; name: string; buoi: string; type: "FREE" | "LIMITED" | "SELECTIVE";
  capacity: number | null; so_em: number | null; so_buoi: number | null; ti_le: number | null;
  khao_sat: { tra_loi: number; diem_tb: number; chon_lai: [number, number] } | null;
};
export type GhiChu = {
  id: string; ky: string; viec_tot: string; kho_khan: string; goi_y: string; tac_gia: string;
  created_at: string; updated_at: string; cua_toi: boolean; duoc_sua: boolean;
};
export type HoSo = {
  clb: { id: string; name: string; term_id: string };
  la_admin: boolean; them_duoc: boolean; ky: KyHoSo[]; ghi_chu: GhiChu[];
  ung_vien: { goc_id: string; name: string; ky: string }[];
};

/** Đọc ba ô ghi chú từ form. Null nếu cả ba trống hoặc có ô quá dài. */
export function docGhiChu(f: FormData): Record<OGhiChu, string> | null {
  const ra = {} as Record<OGhiChu, string>;
  for (const k of O_GHI_CHU) {
    const v = f.get(k);
    // trình duyệt gửi xuống dòng là \r\n còn maxLength đếm \n
    ra[k] = typeof v === "string" ? v.replace(/\r\n/g, "\n").trim() : "";
    if (ra[k].length > GHI_CHU_MAX) return null;
  }
  return O_GHI_CHU.some((k) => ra[k] !== "") ? ra : null;
}

export function docHoSo(rest: Rest, clubId: string): Promise<Kq<HoSo>> {
  return rest.rpc<HoSo>("ho_so_clb", { p_club: clubId });
}
