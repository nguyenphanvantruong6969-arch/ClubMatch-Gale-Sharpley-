/** CT2: kiểu dữ liệu và hàm THUẦN của trang "Gợi ý chỉ tiêu". Phần tính nằm ở `web/api/phan_bo/goi_y_chi_tieu.py`. */
export interface ClbGoiY {
  ma: string; ten: string; buoi: string; tu_do: boolean; cho: number; cho_moi: number;
  /** Đếm nguyện vọng đủ điều kiện: `nv1` đứng đầu, `chua_dap` muốn vào hơn CLB đã nhận. `khong_dat`: chưa đạt điểm của CLB. */
  nv1: number; chua_dap: number; khong_dat: number; da_nhan: number; trong: number;
}
/** Các lượt đổi hạng ở một bước, đã gộp (không có mã học sinh). `null` = không vào CLB nào trong danh sách nguyện vọng. */
export interface DoiGoiY {
  tu: string | null; den: string | null; nv_truoc: number | null; nv_sau: number | null; huong: "vao" | "len" | "xuong" | "ra"; n: number;
}
export interface BuocGoiY {
  stt: number; tu: string; den: string; k: number; tu_con: number; den_con: number;
  ly_do: { tu_trong: number; tu_nv1: number; den_chua_dap: number };
  /** `null`: hết giờ nên không xếp riêng sau bước này (tổng trước và sau vẫn đủ). */
  ket_qua: { nv1_doi: number; ngoai_doi: number; so_len: number; so_xuong: number; nv1: number; ngoai: number; doi: DoiGoiY[] } | null;
}
export interface ThongKeGoiY { tong: number; nv1: number; ngoai: number }
export interface GoiYChiTieu {
  che_do: "de_xuat" | "tu_chon"; khop: boolean | null; clb: ClbGoiY[]; buoc: BuocGoiY[]; so_buoi: number;
  truoc: ThongKeGoiY; sau: ThongKeGoiY; so_tot_hon: number; so_kem_hon: number;
  /** Mỗi phần tử là một lượt đang ngoài nguyện vọng: số bước đã giúp lượt ấy vào, 0 = không rõ bước, null = vẫn chưa vào. */
  o_ngoai: (number | null)[];
}

export interface BuocThu { tu: string; den: string; k: number }

const MA = /^CLB\d{3,6}$/;

/** Thay đổi người dùng muốn thử; đầu vào sai trả `null` để không gọi động cơ. */
export function docBuocThu(tu: unknown, den: unknown, k: unknown): BuocThu | null {
  if (typeof tu !== "string" || typeof den !== "string" || typeof k !== "string") return null;
  if (!MA.test(tu) || !MA.test(den) || tu === den || !/^\d{1,3}$/.test(k) || Number(k) < 1) return null;
  return { tu, den, k: Number(k) };
}

/** Số có dấu: +3, −2, 0. */
export const coDau = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

/** CLB có giới hạn chỗ, theo buổi (giữ thứ tự động cơ trả). */
export function clbTheoBuoi(clb: ClbGoiY[]): { buoi: string; clb: ClbGoiY[] }[] {
  const m = new Map<string, ClbGoiY[]>();
  for (const c of clb) if (!c.tu_do) m.set(c.buoi, [...(m.get(c.buoi) ?? []), c]);
  return [...m].map(([buoi, ds]) => ({ buoi, clb: ds }));
}

/** Câu khuyến nghị: tổng chỗ chuyển, số CLB bớt chỗ, số CLB thêm chỗ. */
export const tomTat = (d: Pick<GoiYChiTieu, "buoc">) => ({
  k: d.buoc.reduce((s, b) => s + b.k, 0), a: new Set(d.buoc.map((b) => b.tu)).size, b: new Set(d.buoc.map((b) => b.den)).size,
});

/** Thiếu chỗ nhất đứng trước (tỉ lệ chọn đầu tiên trên số chỗ), như màn kiosk. */
export const xepTheoThieu = (clb: ClbGoiY[]) => [...clb].sort((p, q) => q.nv1 / (q.cho || 1) - p.nv1 / (p.cho || 1) || (p.ma < q.ma ? -1 : 1));

/** CSV mở được bằng Excel: BOM, xuống dòng CRLF; ô bắt đầu bằng ký tự công thức được thêm dấu nháy đơn. */
export function csv(dong: (string | number)[][]): string {
  const o = (v: string | number) => {
    const s = typeof v === "string" && /^[=+\-@\t\r\u0000]/.test(v) ? `'${v}` : String(v);
    return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  return "\ufeff" + dong.map((d) => d.map(o).join(",")).join("\r\n") + "\r\n";
}
