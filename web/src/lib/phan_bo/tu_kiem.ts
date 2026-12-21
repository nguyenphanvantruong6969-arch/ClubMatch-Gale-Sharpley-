/**
 * BM4: trang "Tự kiểm kết quả". Cam kết hạt giống công bố lúc mở cổng, hạt giống + muối lộ sau khi công bố,
 * gói ẩn danh (chỉ thành viên trường tải) để chạy lại động cơ bằng scripts/tu_kiem_ket_qua.py.
 * Công thức cam kết: SHA-256( chữ số thập phân của hạt giống ‖ term_id (uuid chữ thường) ‖ muối (64 hex) ), mã UTF-8.
 */
import type { Kq, Rest } from "../db/rest";

export interface TuKiem {
  truong: string | null;
  hoc_ky: string;
  giai_doan: string;
  cam_ket: string | null;
  cam_ket_luc: string | null;
  da_cong_bo: boolean;
  hat_giong: number | null;
  muoi: string | null;
  bam_ket_qua: string | null;
  co_goi: boolean;
}

export interface GoiTuKiem {
  phien_ban: 1;
  term_id: string;
  cam_ket: string | null;
  hat_giong: number;
  muoi: string | null;
  du_lieu: Record<string, unknown>;
  ket_qua: unknown[];
  bam_ket_qua: string;
}

/** Chuỗi được băm cho cam kết (trình duyệt và scripts/tu_kiem_ket_qua.py dùng đúng chuỗi này). */
export function chuoiCamKet(hatGiong: number, termId: string, muoi: string): string {
  return `${hatGiong}${termId.toLowerCase()}${muoi}`;
}

/** Đường dẫn công khai của trang tự kiểm theo ngôn ngữ (vi mặc định không có tiền tố). */
export function hrefTuKiem(locale: string, termId: string): string {
  return locale === "en" ? `/en/self-check/${termId}` : `/tu-kiem/${termId}`;
}

export const tenTepTuKiem = (termId: string) => `tu-kiem-${termId}.json`;

/** Thành viên trường tải gói tự kiểm bằng token của CHÍNH mình (hàm SQL kiểm thành viên + đã công bố). */
export function taiGoi(rest: Rest, termId: string): Promise<Kq<GoiTuKiem>> {
  return rest.rpc<GoiTuKiem>("tai_goi_tu_kiem", { p_term: termId });
}

/** Mã lỗi -> mã HTTP cho route tải gói. */
export const MA_HTTP_TU_KIEM: Record<string, number> = { khong_dang_nhap: 401, khong_tim_thay: 404, chua_cong_bo: 409 };
