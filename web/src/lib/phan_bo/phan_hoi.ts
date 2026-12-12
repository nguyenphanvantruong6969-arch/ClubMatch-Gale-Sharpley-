import type { Kq, Rest } from "@/lib/db/rest";
import type { GiaiDoan } from "@/lib/hoc_ky/giai_doan";

/**
 * C3: ba câu hỏi một chạm sau khi xem kết quả. Mỗi câu 3 mức (1..3), khớp `result_feedback` và `gui_phan_hoi` trong SQL.
 * Không bắt buộc, không ảnh hưởng kết quả; admin chỉ thấy tổng hợp (từ 5 người trả lời trở lên).
 */
export const CAU_PHAN_HOI = ["hai_long", "hieu", "cong_bang"] as const;
export type CauPhanHoi = (typeof CAU_PHAN_HOI)[number];
export type TraLoi = Record<CauPhanHoi, number | null>;
export const GIAI_DOAN_PHAN_HOI: readonly GiaiDoan[] = ["PUBLISHED", "APPEAL", "MONITORING"];

export async function docTraLoi(rest: Rest, termId: string): Promise<TraLoi> {
  const r = await rest.select<TraLoi>("result_feedback", `term_id=eq.${termId}&select=hai_long,hieu,cong_bang&limit=1`);
  const d = r.ok ? r.data?.[0] : undefined;
  return { hai_long: d?.hai_long ?? null, hieu: d?.hieu ?? null, cong_bang: d?.cong_bang ?? null };
}

export type ThongKePhanHoi = {
  co_ket_qua: number;
  tra_loi: number;
  toi_thieu: number;
  phan_bo: Record<CauPhanHoi, [number, number, number]> | null;
};

export function docThongKe(rest: Rest, termId: string): Promise<Kq<ThongKePhanHoi>> {
  return rest.rpc<ThongKePhanHoi>("thong_ke_phan_hoi", { p_term: termId });
}

/** Phần trăm làm tròn (0 khi chưa ai trả lời câu đó). */
export function phanTram(dem: readonly number[], i: number): number {
  const tong = dem.reduce((a, b) => a + b, 0);
  return tong ? Math.round((dem[i] / tong) * 100) : 0;
}
