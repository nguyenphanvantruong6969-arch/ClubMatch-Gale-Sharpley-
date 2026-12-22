/** CT2: kiểu dữ liệu và hàm THUẦN của trang "Gợi ý chỉ tiêu". Phần tính nằm ở `web/api/phan_bo/goi_y_chi_tieu.py`. */
export interface ClbGoiY {
  ma: string; ten: string; buoi: string; tu_do: boolean; cho: number; cho_moi: number;
  /** Đếm nguyện vọng đủ điều kiện: `nv1` đứng đầu, `chua_dap` muốn vào hơn CLB đã nhận. `khong_dat`: chưa đạt điểm của CLB. */
  nv1: number; chua_dap: number; khong_dat: number; da_nhan: number; trong: number;
}
export interface BuocGoiY {
  stt: number; tu: string; den: string; k: number; tu_con: number; den_con: number;
  ket_qua: { nv1_doi: number; ngoai_doi: number; so_len: number; so_xuong: number } | null;
}
export interface ThongKeGoiY { tong: number; nv1: number; ngoai: number }
export interface GoiYChiTieu {
  che_do: "de_xuat" | "tu_chon"; khop: boolean | null; clb: ClbGoiY[]; buoc: BuocGoiY[];
  truoc: ThongKeGoiY; sau: ThongKeGoiY; so_tot_hon: number; so_kem_hon: number;
}

export interface BuocThu { tu: string; den: string; k: number }
export type YeuCau = { loai: "chua" } | { loai: "de_xuat" } | { loai: "thu"; buoc: BuocThu } | { loai: "sai" };

const MA = /^CLB\d{3,6}$/;

/** `?tinh=1` = tính đề xuất; `?tu=&den=&k=` = thử một thay đổi; không có gì = chưa tính (mở trang không chạy động cơ). */
export function yeuCauTuUrl(sp: Record<string, string | string[] | undefined>): YeuCau {
  const g = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).trim() : "");
  if (sp.tu !== undefined || sp.den !== undefined || sp.k !== undefined) {
    const [tu, den, k] = [g("tu"), g("den"), g("k")];
    if (!MA.test(tu) || !MA.test(den) || tu === den || !/^\d{1,3}$/.test(k) || Number(k) < 1) return { loai: "sai" };
    return { loai: "thu", buoc: { tu, den, k: Number(k) } };
  }
  return g("tinh") === "1" ? { loai: "de_xuat" } : { loai: "chua" };
}

/** Số có dấu: +3, −2, 0. */
export const coDau = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

/** CLB có giới hạn chỗ, theo buổi (giữ thứ tự động cơ trả). */
export function clbTheoBuoi(clb: ClbGoiY[]): { buoi: string; clb: ClbGoiY[] }[] {
  const m = new Map<string, ClbGoiY[]>();
  for (const c of clb) if (!c.tu_do) m.set(c.buoi, [...(m.get(c.buoi) ?? []), c]);
  return [...m].map(([buoi, ds]) => ({ buoi, clb: ds }));
}
