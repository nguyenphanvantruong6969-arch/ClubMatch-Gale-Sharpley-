import type { Kq, Rest } from "@/lib/db/rest";

/**
 * C4: báo sai dữ liệu trong 3 ngày. Khớp bảng `appeal` và các hàm `gui_khieu_nai`, `xu_ly_khieu_nai`, `ds_khieu_nai`
 * trong SQL. Hạn 72 giờ tính từ lúc học kỳ vào APPEAL (`term.phase_changed_at`), đúng mốc chuyển APPEAL sang MONITORING.
 */
export const LOAI_KHIEU_NAI = ["diem_sai", "huy_chuong_sai", "phieu_sai", "khac"] as const;
export type LoaiKhieuNai = (typeof LOAI_KHIEU_NAI)[number];
export const TRANG_THAI_KHIEU_NAI = ["cho", "dang_xem", "chap_nhan", "tu_choi"] as const;
export type TrangThaiKhieuNai = (typeof TRANG_THAI_KHIEU_NAI)[number];
export const TRANG_THAI_XU_LY = ["dang_xem", "chap_nhan", "tu_choi"] as const;
export const HAN_GIO = 72;
export const TOI_DA = 3;
export const ND_MIN = 10;
export const ND_MAX = 1000;

export type KhieuNai = {
  id: string;
  day_id: string | null;
  loai: LoaiKhieuNai;
  noi_dung: string;
  trang_thai: TrangThaiKhieuNai;
  tra_loi: string | null;
  created_at: string;
};

export type KhieuNaiAdmin = Omit<KhieuNai, "day_id"> & { buoi: string | null; ma_hs: string | null; ten: string; xu_ly_luc: string | null };

/** Cửa sổ báo sai: `mo` khi đang APPEAL và chưa quá hạn; `chua` trước APPEAL; `dong` sau đó. */
export type CuaSo = { trangThai: "chua" | "mo" | "dong"; hetLuc: Date | null };

export function cuaSo(phase: string, phaseChangedAt: string | null, bay: Date = new Date()): CuaSo {
  if (phase === "PUBLISHED") return { trangThai: "chua", hetLuc: null };
  if (phase !== "APPEAL" || !phaseChangedAt) return { trangThai: "dong", hetLuc: null };
  const het = new Date(new Date(phaseChangedAt).getTime() + HAN_GIO * 3600 * 1000);
  if (Number.isNaN(het.getTime())) return { trangThai: "dong", hetLuc: null };
  return { trangThai: bay < het ? "mo" : "dong", hetLuc: het };
}

/** Nội dung hợp lệ theo cùng luật với SQL (sau khi cắt khoảng trắng hai đầu). */
export function noiDungHopLe(s: string): boolean {
  const n = [...s.trim()].length;
  return n >= ND_MIN && n <= ND_MAX;
}

export async function docKhieuNaiCuaToi(rest: Rest, termId: string): Promise<Kq<{ cuaSo: CuaSo; don: KhieuNai[] }>> {
  const [hk, ds] = await Promise.all([
    rest.select<{ phase: string; phase_changed_at: string | null }>("term", `id=eq.${termId}&select=phase,phase_changed_at&limit=1`),
    rest.select<KhieuNai>("appeal", `term_id=eq.${termId}&select=id,day_id,loai,noi_dung,trang_thai,tra_loi,created_at&order=created_at`),
  ]);
  if (!hk.ok || !ds.ok) return { ok: false, data: null, errors: hk.ok ? ds.errors : hk.errors };
  const h = hk.data?.[0];
  return { ok: true, data: { cuaSo: cuaSo(h?.phase ?? "", h?.phase_changed_at ?? null), don: ds.data ?? [] }, errors: [] };
}

export function docKhieuNaiAdmin(rest: Rest, termId: string): Promise<Kq<KhieuNaiAdmin[]>> {
  return rest.rpc<KhieuNaiAdmin[]>("ds_khieu_nai", { p_term: termId });
}
