import type { Kq, Rest } from "@/lib/db/rest";
import type { GiaiDoan } from "@/lib/hoc_ky/giai_doan";

/**
 * BS1: khảo sát tuần 3. Ba tuần sau khi công bố kết quả, mỗi học sinh trả lời ngắn về CLB em THỰC SỰ đang học.
 * Khớp bảng `khao_sat_tuan3` và các hàm `khao_sat_cua_toi`, `gui_khao_sat`, `thong_ke_khao_sat`, `thong_ke_khao_sat_clb` trong
 * `web/neon/migrations/20261215100000_bs1_khao_sat_tuan3.sql`. Đây là câu trả lời THẬT, không phải số mô phỏng, và không bao giờ
 * đi vào ưu tiên xếp chỗ.
 */
/** Cửa sổ: mở sau `MO_SAU_NGAY` ngày kể từ lúc công bố, mở trong `MO_TRONG_NGAY` ngày. Phải khớp `app.khao_sat_cua_so` (có test giữ). */
export const MO_SAU_NGAY = 21;
export const MO_TRONG_NGAY = 14;
/** Dưới ngưỡng này admin/giáo viên không thấy điểm hay phân bố (cùng ngưỡng với C3). */
export const TOI_THIEU = 5;
export const NHAN_XET_TOI_DA = 300;
export const DIEM = [1, 2, 3, 4, 5] as const;
export const GIAI_DOAN_KHAO_SAT: readonly GiaiDoan[] = ["PUBLISHED", "APPEAL", "MONITORING"];

export type TrangThaiKhaoSat = "chua_cong_bo" | "chua_mo" | "dang_mo" | "da_dong";
const NGAY_MS = 86_400_000;

/** Bản TypeScript của `app.khao_sat_trang_thai`: `congBo` là lần đầu học kỳ sang PUBLISHED (null nếu chưa). */
export function trangThaiCuaSo(congBo: string | null, phase: GiaiDoan, bayGio: number): TrangThaiKhaoSat {
  const t = congBo ? Date.parse(congBo) : NaN;
  if (!Number.isFinite(t)) return "chua_cong_bo";
  if (phase === "ARCHIVED") return "da_dong";
  if (!GIAI_DOAN_KHAO_SAT.includes(phase)) return "chua_cong_bo";
  const mo = t + MO_SAU_NGAY * NGAY_MS;
  const dong = mo + MO_TRONG_NGAY * NGAY_MS;
  return bayGio < mo ? "chua_mo" : bayGio < dong ? "dang_mo" : "da_dong";
}

export type ClbKhaoSat = {
  club_id: string;
  ten: string;
  da_tra_loi: boolean;
  hai_long: number | null;
  chon_lai: boolean | null;
  nhan_xet: string | null;
};
export type KhaoSatCuaToi = { trang_thai: TrangThaiKhaoSat; mo: string | null; dong: string | null; clb: ClbKhaoSat[] };

export type GopKhaoSat = {
  tra_loi: number;
  diem_tb: number;
  phan_bo: [number, number, number, number, number];
  /** [có, không] */
  chon_lai: [number, number];
  co_nhan_xet: number;
};
export type ThongKeKhaoSat = {
  co_cho: number;
  tra_loi: number;
  toi_thieu: number;
  tong: GopKhaoSat | null;
  clb: (GopKhaoSat & { club_id: string; ten: string })[];
  clb_an: number;
  trang_thai: TrangThaiKhaoSat;
};
export type ThongKeKhaoSatClb = { tra_loi: number; toi_thieu: number; tong: GopKhaoSat | null };

export function docKhaoSatCuaToi(rest: Rest, termId: string): Promise<Kq<KhaoSatCuaToi>> {
  return rest.rpc<KhaoSatCuaToi>("khao_sat_cua_toi", { p_term: termId });
}
export function docThongKeKhaoSat(rest: Rest, termId: string): Promise<Kq<ThongKeKhaoSat>> {
  return rest.rpc<ThongKeKhaoSat>("thong_ke_khao_sat", { p_term: termId });
}
export function docThongKeKhaoSatClb(rest: Rest, clubId: string): Promise<Kq<ThongKeKhaoSatClb>> {
  return rest.rpc<ThongKeKhaoSatClb>("thong_ke_khao_sat_clb", { p_club: clubId });
}

/** Học kỳ gần nhất đã công bố của trường (phần khảo sát chỉ có nghĩa ở các học kỳ này). */
export async function docHocKyKhaoSat(rest: Rest, orgId: string): Promise<Kq<{ id: string; name: string; phase: GiaiDoan } | null>> {
  const r = await rest.select<{ id: string; name: string; phase: GiaiDoan }>(
    "term", `org_id=eq.${orgId}&phase=in.(PUBLISHED,APPEAL,MONITORING)&select=id,name,phase&order=created_at.desc&limit=1`);
  if (!r.ok) return { ok: false, data: null, errors: r.errors };
  return { ok: true, data: r.data?.[0] ?? null, errors: [] };
}

export type DauVaoGui = { hai_long: unknown; chon_lai: unknown; nhan_xet: unknown };
export type KetQuaKiem = { ok: true; hai_long: number; chon_lai: boolean; nhan_xet: string | null } | { ok: false };

/** Kiểm đầu vào của biểu mẫu trước khi gọi SQL (SQL kiểm lại): điểm 1..5, có/không, nhận xét tùy chọn ≤ 300 ký tự. */
export function kiemTraGui(d: DauVaoGui): KetQuaKiem {
  const hl = Number(d.hai_long);
  if (!Number.isInteger(hl) || hl < 1 || hl > 5) return { ok: false };
  if (d.chon_lai !== "1" && d.chon_lai !== "0") return { ok: false };
  const nx = typeof d.nhan_xet === "string" ? d.nhan_xet.trim() : "";
  if ([...nx].length > NHAN_XET_TOI_DA || nx.includes("\u0000")) return { ok: false };
  return { ok: true, hai_long: hl, chon_lai: d.chon_lai === "1", nhan_xet: nx === "" ? null : nx };
}

/** Phần trăm làm tròn trên tổng (0 khi chưa ai trả lời). */
export function phanTramKhaoSat(dem: readonly number[], i: number): number {
  const tong = dem.reduce((a, b) => a + b, 0);
  return tong ? Math.round((dem[i] / tong) * 100) : 0;
}
