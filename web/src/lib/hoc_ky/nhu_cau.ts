/** CT2: bảng nhu cầu và tăng chỗ ở giai đoạn "Xem nhu cầu". Quyền và luật "chỉ tăng" do RLS + trigger `guard_club` quyết. */
import type { Kq, Loi, Rest } from "../db/rest";
import { UUID } from "../portal/dieu_huong";

/** `nv1`: số học sinh xếp CLB này đầu danh sách của buổi; `chon`: số học sinh có chọn CLB này. Chỉ đếm phiếu đã nộp. */
export interface NhuCau { club_id: string; nv1: number; chon: number }

export const CHO_TOI_DA = 1000;

/** Số đếm theo CLB; lỗi (ví dụ hàm SQL chưa có trên máy chủ) thì trả bảng rỗng để ô tăng chỗ vẫn dùng được. */
export async function docNhuCau(rest: Rest, termId: string): Promise<Map<string, NhuCau>> {
  const r = await rest.rpc<NhuCau[]>("nhu_cau_clb", { p_term: termId });
  return new Map((r.ok && Array.isArray(r.data) ? r.data : []).map((d) => [d.club_id, d]));
}

const loi = (code: string, params: Loi["params"] = {}): Kq<never> => ({ ok: false, data: null, errors: [{ code, params }] });

/** Tăng số chỗ của một CLB. Điều kiện `capacity=lt.` nằm ngay trong câu ghi nên hai người lưu cùng lúc không làm giảm chỗ của nhau. */
export async function tangCho(rest: Rest, clubId: string, moi: string): Promise<Kq<{ clb: string; so: number }>> {
  if (!UUID.test(clubId)) return loi("khong_tim_thay");
  if (!/^\d{1,4}$/.test(moi) || Number(moi) < 1 || Number(moi) > CHO_TOI_DA) return loi("thieu_so_cho");
  const so = Number(moi);
  const c = await rest.select<{ name: string; capacity: number | null }>("club", `id=eq.${clubId}&select=name,capacity&limit=1`);
  if (!c.ok) return { ok: false, data: null, errors: c.errors };
  const cu = c.data?.[0];
  if (!cu || cu.capacity === null) return loi("khong_tim_thay");
  if (so <= cu.capacity) return loi("cho_chi_tang", { cho: cu.capacity });
  const r = await rest.patch("club", `id=eq.${clubId}&capacity=lt.${so}`, { capacity: so });
  return r.ok ? { ok: true, data: { clb: cu.name, so }, errors: [] } : { ok: false, data: null, errors: r.errors };
}
