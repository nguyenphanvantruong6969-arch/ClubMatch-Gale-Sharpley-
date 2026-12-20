import type { Kq, Rest } from "@/lib/db/rest";
import type { GiaiDoan } from "@/lib/hoc_ky/giai_doan";
import type { DongLyDo } from "@/lib/phan_bo/ket_qua";

/**
 * C2/UX2: kết quả của chính học sinh, đọc từ bảng `ket_qua_cong_bo` dựng sẵn lúc công bố (chép lần xếp đã chọn). RLS chỉ trả
 * dòng của chính em. Trang này chỉ đọc; không có đường ghi.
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

/** UX2: một dòng của bảng dựng sẵn lúc công bố (`ket_qua_cong_bo`, RLS: chỉ dòng của chính em). */
export type DongSan = DongKetQua & {
  term_id: string;
  term_name: string;
  term_created_at: string;
  day_label: string;
  clb: Record<string, { name: string; type: string }>;
  published_at: string;
  term: { phase: GiaiDoan } | null;
};

const COT_SAN = "term_id,term_name,term_created_at,day_id,day_label,club_id,rank,lottery_no,reason,lines,clb,published_at,term(phase)";

async function hocKyCongBo(rest: Rest, orgId: string): Promise<Kq<{ id: string; name: string; phase: GiaiDoan }[]>> {
  return rest.select("term", `org_id=eq.${orgId}&phase=in.(${GIAI_DOAN_CONG_BO.join(",")})&select=id,name,phase&order=created_at.desc&limit=5`);
}

/** Gom các dòng dựng sẵn (học kỳ tạo sau đứng trước) thành kết quả của học kỳ công bố gần nhất. Hàm thuần. */
export function gomKetQua(ds: readonly DongSan[]): KetQuaCuaToi | null {
  const dau = ds[0];
  if (!dau) return null;
  const cua = ds.filter((d) => d.term_id === dau.term_id);
  const ngay: { id: string; label: string }[] = [];
  const clb: KetQuaCuaToi["clb"] = {};
  for (const d of cua) {
    if (!ngay.some((n) => n.id === d.day_id)) ngay.push({ id: d.day_id, label: d.day_label });
    Object.assign(clb, d.clb ?? {});
  }
  ngay.sort((a, b) => a.label.localeCompare(b.label));
  return {
    hocKy: { id: dau.term_id, name: dau.term_name, phase: dau.term?.phase ?? "PUBLISHED" },
    ngay,
    clb,
    dong: cua.map(({ day_id, club_id, rank, lottery_no, reason, lines }) => ({ day_id, club_id, rank, lottery_no, reason, lines })),
  };
}

/** Học kỳ công bố gần nhất có kết quả của em; null khi chưa có. MỘT truy vấn vào bảng dựng sẵn lúc công bố (UX2). */
export async function docKetQuaCuaToi(rest: Rest, orgId: string): Promise<Kq<KetQuaCuaToi | null>> {
  const r = await rest.select<DongSan>("ket_qua_cong_bo", `org_id=eq.${orgId}&select=${COT_SAN}&order=term_created_at.desc,day_label.asc&limit=60`);
  if (!r.ok) return { ok: false, data: null, errors: r.errors };
  return { ok: true, data: gomKetQua(r.data ?? []), errors: [] };
}

/** Có kết quả đã công bố cho em ở trường này không (dải báo trên cổng học sinh). Lỗi -> coi như không. */
export async function coKetQua(rest: Rest, orgId: string): Promise<boolean> {
  const hk = await hocKyCongBo(rest, orgId);
  const ids = hk.ok ? (hk.data ?? []).map((h) => h.id) : [];
  if (!ids.length) return false;
  const r = await rest.select<{ term_id: string }>("allocation_result", `term_id=in.(${ids.join(",")})&select=term_id&limit=1`);
  return r.ok && (r.data?.length ?? 0) > 0;
}
