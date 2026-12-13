import type { Kq, Rest } from "@/lib/db/rest";
import type { GiaiDoan } from "@/lib/hoc_ky/giai_doan";
import type { DongLyDo } from "@/lib/phan_bo/ket_qua";

/**
 * C2: kết quả của chính học sinh. RLS (`allocation_result_select`, C1) chỉ trả dòng của chính em, của lần xếp đã chọn,
 * khi học kỳ đã công bố (PUBLISHED trở đi). Trang này chỉ đọc; không có đường ghi.
 */
export const GIAI_DOAN_CONG_BO: readonly GiaiDoan[] = ["PUBLISHED", "APPEAL", "MONITORING", "ARCHIVED"];

export type DongKetQua = {
  day_id: string;
  club_id: string | null;
  rank: number | null;
  lottery_no: number | null;
  reason: string;
  lines: DongLyDo[];
};
export type KetQuaCuaToi = {
  hocKy: { id: string; name: string; phase: GiaiDoan };
  ngay: { id: string; label: string }[];
  clb: Record<string, { name: string; type: string }>;
  dong: DongKetQua[];
};

const COT = "day_id,club_id,rank,lottery_no,reason,lines";

async function hocKyCongBo(rest: Rest, orgId: string): Promise<Kq<{ id: string; name: string; phase: GiaiDoan }[]>> {
  return rest.select("term", `org_id=eq.${orgId}&phase=in.(${GIAI_DOAN_CONG_BO.join(",")})&select=id,name,phase&order=created_at.desc&limit=5`);
}

/** Học kỳ công bố gần nhất có kết quả của em; null khi chưa có. */
export async function docKetQuaCuaToi(rest: Rest, orgId: string): Promise<Kq<KetQuaCuaToi | null>> {
  const hk = await hocKyCongBo(rest, orgId);
  if (!hk.ok) return { ok: false, data: null, errors: hk.errors };
  for (const h of hk.data ?? []) {
    const kq = await rest.select<DongKetQua>("allocation_result", `term_id=eq.${h.id}&select=${COT}`);
    if (!kq.ok) return { ok: false, data: null, errors: kq.errors };
    if (!kq.data?.length) continue;
    const [ngay, clb] = await Promise.all([
      rest.select<{ id: string; label: string }>("session_day", `term_id=eq.${h.id}&select=id,label&order=label`),
      rest.select<{ id: string; name: string; type: string }>("club", `term_id=eq.${h.id}&select=id,name,type`),
    ]);
    if (!ngay.ok) return { ok: false, data: null, errors: ngay.errors };
    if (!clb.ok) return { ok: false, data: null, errors: clb.errors };
    return {
      ok: true,
      errors: [],
      data: {
        hocKy: h,
        ngay: (ngay.data ?? []).filter((n) => kq.data!.some((d) => d.day_id === n.id)),
        clb: Object.fromEntries((clb.data ?? []).map((c) => [c.id, { name: c.name, type: c.type }])),
        dong: kq.data,
      },
    };
  }
  return { ok: true, data: null, errors: [] };
}

/** Có kết quả đã công bố cho em ở trường này không (dải báo trên cổng học sinh). Lỗi -> coi như không. */
export async function coKetQua(rest: Rest, orgId: string): Promise<boolean> {
  const hk = await hocKyCongBo(rest, orgId);
  const ids = hk.ok ? (hk.data ?? []).map((h) => h.id) : [];
  if (!ids.length) return false;
  const r = await rest.select<{ term_id: string }>("allocation_result", `term_id=in.(${ids.join(",")})&select=term_id&limit=1`);
  return r.ok && (r.data?.length ?? 0) > 0;
}
