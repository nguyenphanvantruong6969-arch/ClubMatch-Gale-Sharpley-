import type { Kq, Rest } from "@/lib/db/rest";

/**
 * D1: bảng công bằng của một lần xếp. Khớp hàm SQL `public.cong_bang(p_term, p_run)`.
 * Đơn vị đếm là một em ở một buổi. Lớp dưới NGUONG_LOP lượt chỉ có tổng số, không có phân bố.
 */
export const NGUONG_LOP = 5;

export type DemNhom = {
  n: number; nv1: number; co_nv: number; tu_do: number; chua_co: number; cham_boc_tham: number;
};

export type CongBang = {
  run: { id: string; created_at: string; chosen: boolean };
  tong: DemNhom & { vao_nho_boc_tham: number; so_em: number };
  theo_hang: { rank: number; n: number }[];
  theo_buoi: (DemNhom & { label: string })[];
  theo_lop: ({ lop: string; n: number; an: true } | (DemNhom & { lop: string; an: false; vao_nho_boc_tham: number }))[];
};

/** Tỉ lệ phần trăm, làm tròn một chữ số thập phân; 0 khi tổng là 0. */
export function tiLe(n: number, tong: number): number {
  if (!tong || tong < 0 || !Number.isFinite(n)) return 0;
  return Math.round((n / tong) * 1000) / 10;
}

/** 71.1 -> "71,1%" (vi) / "71.1%" (en). Chỉ để hiển thị: giá trị giữ nguyên một chữ số thập phân của `tiLe`. */
export const phanTramChu = (locale: string, pt: number, toiThieu = 0) =>
  new Intl.NumberFormat(locale === "en" ? "en-GB" : "vi-VN", { style: "percent", minimumFractionDigits: toiThieu, maximumFractionDigits: 1 }).format(pt / 100);

/** Nguyện vọng 2 trở xuống: có nguyện vọng nhưng không phải nguyện vọng 1. */
export function nvSau(d: Pick<DemNhom, "co_nv" | "nv1">): number {
  return Math.max(0, d.co_nv - d.nv1);
}

/** Số lần xếp hợp lệ trên URL: chỉ nhận uuid, còn lại xem lần đã chọn. */
export function lanTuUrl(v: string | string[] | undefined, uuid: RegExp): string | null {
  const s = Array.isArray(v) ? v[0] : v;
  return s && uuid.test(s) ? s : null;
}

export function docCongBang(rest: Rest, termId: string, runId: string | null): Promise<Kq<CongBang>> {
  return rest.rpc<CongBang>("cong_bang", runId ? { p_term: termId, p_run: runId } : { p_term: termId });
}
