import type { Kq, Rest } from "@/lib/db/rest";

/**
 * NF2: thông báo một chiều của câu lạc bộ. Khớp các hàm SQL `dang_thong_bao_clb`, `xoa_thong_bao_clb`,
 * `thong_bao_clb_quan_ly`, `thong_bao_clb_cua_toi`, `da_xem_thong_bao_clb` (migration 20261221110000_nf2_thong_bao_clb.sql).
 */
export const TIEU_DE_MAX = 120;
export const NOI_DUNG_MAX = 2000;
export const TOI_DA_24_GIO = 10;

export type ThongBaoQuanLy = {
  id: string; tieu_de: string; noi_dung: string; created_at: string; so_nhan: number; da_xem: number; cua_toi: boolean; xoa_duoc: boolean;
};
export type QuanLyClb = {
  term: { id: string; name: string; phase: string };
  org_id: string;
  clb: { id: string; name: string; so_em: number };
  thong_bao: ThongBaoQuanLy[];
};
export type ThongBaoCuaEm = {
  id: string; club_id: string; club_name: string; tieu_de: string; noi_dung: string; created_at: string; da_xem: boolean;
};

export function docQuanLy(rest: Rest, clubId: string): Promise<Kq<QuanLyClb>> {
  return rest.rpc<QuanLyClb>("thong_bao_clb_quan_ly", { p_club: clubId });
}

export function docCuaToi(rest: Rest, termId: string): Promise<Kq<ThongBaoCuaEm[]>> {
  return rest.rpc<ThongBaoCuaEm[]>("thong_bao_clb_cua_toi", { p_term: termId });
}

export function danhDauDaXem(rest: Rest, ids: string[]): Promise<Kq<{ da_xem: number }>> {
  return rest.rpc<{ da_xem: number }>("da_xem_thong_bao_clb", { p_ids: ids.slice(0, 100) });
}

/** Trình duyệt gửi xuống dòng là CRLF; đổi về LF để đếm ký tự giống ô nhập và giống SQL. */
export function chuanXuongDong(s: string): string {
  return s.replace(/\r\n?/g, "\n");
}

/** Độ dài hợp lệ sau khi bỏ khoảng trắng hai đầu (khớp CHECK trong SQL). */
export function hopLe(tieuDe: string, noiDung: string): boolean {
  const a = tieuDe.trim().length;
  const b = noiDung.trim().length;
  return a >= 1 && a <= TIEU_DE_MAX && b >= 1 && b <= NOI_DUNG_MAX;
}

/** Id các thông báo em chưa xem, để đánh dấu khi em mở trang kết quả. */
export function chuaXem(ds: ThongBaoCuaEm[]): string[] {
  return ds.filter((x) => !x.da_xem).map((x) => x.id);
}
