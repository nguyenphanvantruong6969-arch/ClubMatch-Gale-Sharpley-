import type { Kq, Rest } from "@/lib/db/rest";

/**
 * C6: lời mời từ danh sách chờ. Khớp bảng `seat_offer`, `placement_change` và các hàm `tra_loi_loi_moi`, `tra_cho`,
 * `moi_tiep_theo`, `tong_quan_cho` trong SQL. Khi một chỗ trống ra (em khác trả chỗ, từ chối, hết hạn, hoặc nhà trường tăng
 * sức chứa), em kế tiếp trong danh sách chờ được mời và có 48 giờ để nhận hoặc từ chối.
 */
export const HAN_LOI_MOI_GIO = 48;
export const GIAI_DOAN_CHO = ["PUBLISHED", "APPEAL", "MONITORING"] as const;
export const TRANG_THAI_LOI_MOI = ["cho", "nhan", "tu_choi", "het_han", "huy"] as const;
export type TrangThaiLoiMoi = (typeof TRANG_THAI_LOI_MOI)[number];

export type LoiMoi = {
  id: string;
  club_id: string;
  day_id: string;
  rank: number | null;
  trang_thai: TrangThaiLoiMoi;
  het_luc: string;
  created_at: string;
};

export type DoiCho = { id: number; day_id: string; club_id: string | null; ly_do: "nhan_loi_moi" | "tra_cho" | "vang" | "vong_2" | "co_hoi_2" | "admin_doi"; at: string };

export type TongQuanClb = {
  club_id: string; name: string; day_id: string; capacity: number;
  dang_giu: number; moi_mo: number; da_nhan: number; cho_xep: number;
};

export function moChoGiaiDoan(phase: string): boolean {
  return (GIAI_DOAN_CHO as readonly string[]).includes(phase);
}

/** Lời mời còn trả lời được: đang chờ và chưa quá hạn (hạn kiểm lại ở SQL; đây chỉ để hiện đúng ngay trên trang). */
export function conHieuLuc(o: Pick<LoiMoi, "trang_thai" | "het_luc">, bay: Date = new Date()): boolean {
  const het = new Date(o.het_luc);
  return o.trang_thai === "cho" && !Number.isNaN(het.getTime()) && bay < het;
}

/** Trạng thái để hiện: lời mời "cho" đã quá hạn được hiện là hết hạn dù cron chưa kịp đánh dấu. */
export function trangThaiHien(o: Pick<LoiMoi, "trang_thai" | "het_luc">, bay: Date = new Date()): TrangThaiLoiMoi {
  return o.trang_thai === "cho" && !conHieuLuc(o, bay) ? "het_han" : o.trang_thai;
}

/** Chỗ hiện tại mỗi buổi: thay đổi mới nhất (id lớn nhất) đè lên kết quả gốc của lần xếp. */
export function choHienTai(goc: { day_id: string; club_id: string | null }[], doi: DoiCho[]): Map<string, string | null> {
  const m = new Map<string, string | null>(goc.map((g) => [g.day_id, g.club_id]));
  const moiNhat = new Map<string, DoiCho>();
  for (const d of doi) {
    const cu = moiNhat.get(d.day_id);
    if (!cu || d.id > cu.id) moiNhat.set(d.day_id, d);
  }
  for (const [day, d] of moiNhat) m.set(day, d.club_id);
  return m;
}

/** Số chỗ còn có thể mời: sức chứa trừ người đang giữ và lời mời đang mở. */
export function choTrong(c: Pick<TongQuanClb, "capacity" | "dang_giu" | "moi_mo">): number {
  return Math.max(0, c.capacity - c.dang_giu - c.moi_mo);
}

export async function docChoCuaToi(rest: Rest, termId: string): Promise<Kq<{ loiMoi: LoiMoi[]; doi: DoiCho[] }>> {
  const [lm, dc] = await Promise.all([
    rest.select<LoiMoi>("seat_offer", `term_id=eq.${termId}&select=id,club_id,day_id,rank,trang_thai,het_luc,created_at&order=created_at.desc`),
    rest.select<DoiCho>("placement_change", `term_id=eq.${termId}&select=id,day_id,club_id,ly_do,at&order=id`),
  ]);
  if (!lm.ok || !dc.ok) return { ok: false, data: null, errors: lm.ok ? dc.errors : lm.errors };
  return { ok: true, data: { loiMoi: lm.data ?? [], doi: dc.data ?? [] }, errors: [] };
}

export function docTongQuanCho(rest: Rest, termId: string): Promise<Kq<TongQuanClb[]>> {
  return rest.rpc<TongQuanClb[]>("tong_quan_cho", { p_term: termId });
}
