import type { Kq, Rest } from "@/lib/db/rest";

/**
 * NF1: nhà trường đổi chỗ một em bằng tay sau công bố. Khớp `doi_cho_tay` và `doi_cho_tay_du_lieu` trong SQL
 * (migration 20261221100000_nf1_doi_cho_tay.sql). Lý do bắt buộc 10..500 ký tự và chỉ admin đọc được.
 */
export const LY_DO_MIN = 10;
export const LY_DO_MAX = 500;
export const GIAI_DOAN_DOI_TAY = ["PUBLISHED", "APPEAL", "MONITORING"] as const;
export const SO_KET_QUA_TIM = 30;

export type ClbDoi = {
  id: string; name: string; day_id: string; type: string; capacity: number | null; dang_giu: number; moi_mo: number;
};
export type HsDoi = { membership_id: string; ten: string; ma: string; lop: string; cho: Record<string, string | null> };
export type DonDoi = { id: string; membership_id: string; day_id: string | null; loai: string; trang_thai: string; created_at: string };
export type DaDoi = {
  id: number; membership_id: string; day_id: string; club_id: string | null; ly_do: string;
  appeal_id: string | null; vuot_suc_chua: boolean; at: string;
};
export type DuLieuDoiTay = {
  term: { id: string; name: string; phase: string };
  buoi: { id: string; label: string }[];
  clb: ClbDoi[];
  hoc_sinh: HsDoi[];
  don: DonDoi[];
  da_doi: DaDoi[];
};

export function docDuLieuDoiTay(rest: Rest, termId: string): Promise<Kq<DuLieuDoiTay>> {
  return rest.rpc<DuLieuDoiTay>("doi_cho_tay_du_lieu", { p_term: termId });
}

export function moDoiTay(phase: string): boolean {
  return (GIAI_DOAN_DOI_TAY as readonly string[]).includes(phase);
}

/** Bỏ dấu tiếng Việt và viết thường để tìm tên không phân biệt dấu ("nguyen" khớp "Nguyễn"). */
export function chuanHoa(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "d").toLowerCase().trim();
}

/** Học sinh khớp mọi từ của truy vấn (tên, mã, lớp). Truy vấn rỗng thì không trả ai, để trang không đổ cả trường ra. */
export function timHocSinh(ds: HsDoi[], q: string, toiDa = SO_KET_QUA_TIM): HsDoi[] {
  const tu = chuanHoa(q).split(/\s+/).filter(Boolean);
  if (tu.length === 0) return [];
  return ds.filter((h) => {
    const chu = chuanHoa(`${h.ten} ${h.ma} ${h.lop}`);
    return tu.every((x) => chu.includes(x));
  }).slice(0, toiDa);
}

/** Chỗ còn lại của một CLB: null nếu không giới hạn (CLB tự do hoặc không đặt sức chứa). */
export function choConLai(c: Pick<ClbDoi, "type" | "capacity" | "dang_giu" | "moi_mo">): number | null {
  if (c.type === "FREE" || c.capacity === null) return null;
  return Math.max(0, c.capacity - c.dang_giu - c.moi_mo);
}

export function clbCuaBuoi(ds: ClbDoi[], dayId: string): ClbDoi[] {
  return ds.filter((c) => c.day_id === dayId).sort((a, b) => a.name.localeCompare(b.name, "vi"));
}

export function lyDoHopLe(s: string): boolean {
  const n = s.trim().length;
  return n >= LY_DO_MIN && n <= LY_DO_MAX;
}
