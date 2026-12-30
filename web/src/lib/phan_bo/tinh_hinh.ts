import type { Kq, Rest } from "@/lib/db/rest";

/**
 * QL1: tình hình CLB (chỉ đọc). Khớp hàm `tinh_hinh_clb` trong SQL. Ngưỡng cờ nằm ở SQL.
 * Thiếu điểm danh nghĩa là chưa ai ghi, không phải CLB không hoạt động.
 */
export const CO_TINH_HINH = ["lau_chua_diem_danh", "giam", "nhieu_hoc_sinh_vang"] as const;
export type CoTinhHinh = (typeof CO_TINH_HINH)[number];

export type ClbTinhHinh = {
  id: string; name: string; buoi: string | null; so_em: number; so_buoi: number; buoi_cuoi: string | null;
  co_mat: number; vang: number; vang_phep: number;
  ti_le: number | null; ti_le_3_cuoi: number | null; ti_le_3_truoc: number | null;
  so_em_hay_vang: number;
  /** Số ngày từ mốc đếm (buổi cuối, ngày công bố hoặc ngày bắt đầu lịch); null khi không có mốc. */
  so_ngay: number | null;
  co: CoTinhHinh[];
};
export type TinhHinh = { term: { id: string; name: string; phase: string }; clb: ClbTinhHinh[] };

/** 0.756 -> 76. Không có số liệu thì null (không bao giờ hiện 0 %). */
export function phanTram(tiLe: number | null): number | null {
  return tiLe === null ? null : Math.round(tiLe * 100);
}

/** Số liệu thật cho câu lý do của một cờ. */
export function soLieuLyDo(c: ClbTinhHinh) {
  return { ngay: c.so_ngay ?? 0, truoc: `${phanTram(c.ti_le_3_truoc) ?? 0}%`, cuoi: `${phanTram(c.ti_le_3_cuoi) ?? 0}%`, vang: c.so_em_hay_vang, em: c.so_em };
}

/** "2026-12-01" -> ngày hiển thị theo ngôn ngữ, không lệch múi giờ. */
export function ngayHien(ngay: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(new Date(`${ngay}T00:00:00Z`));
}

export function docTinhHinh(rest: Rest, termId: string): Promise<Kq<TinhHinh>> {
  return rest.rpc<TinhHinh>("tinh_hinh_clb", { p_term: termId });
}
