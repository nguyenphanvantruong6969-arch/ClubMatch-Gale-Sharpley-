import type { Kq, Rest } from "@/lib/db/rest";
import { nvSau, tiLe, type CongBang } from "@/lib/phan_bo/cong_bang";
import type { KhieuNaiAdmin } from "@/lib/phan_bo/khieu_nai";
import type { TongQuanClb } from "@/lib/phan_bo/danh_sach_cho";
import type { ThongKePhanHoi } from "@/lib/phan_bo/phan_hoi";
import type { DongCauLyDo } from "@/lib/phan_bo/ly_do";

/**
 * BS3: ba tài liệu in (Lưu PDF bằng hộp in của trình duyệt): biên bản bốc thăm, phiếu giải trình, báo cáo tổng hợp.
 * Khớp hàm SQL `public.bien_ban_boc_tham(term, run)` và `public.phieu_giai_trinh(term, ms)`; báo cáo tổng hợp chỉ ghép các hàm có sẵn
 * (D1 `cong_bang`, C3 `thong_ke_phan_hoi`, C4 `ds_khieu_nai`, C6 `tong_quan_cho`), không có đường ghi nào.
 */
export type BienBan = {
  term: { id: string; name: string; phase: string; org: string };
  run: {
    id: string; seed: number; input_hash: string; result_hash: string; dau_van_tay: string | null;
    created_at: string; chosen_at: string | null; ai_chay: string; co_nguoi_chay: boolean;
  };
  khoa_luc: string | null;
  so_lan_xep: number;
  tong: CongBang["tong"];
};

export function docBienBan(rest: Rest, termId: string, runId: string | null): Promise<Kq<BienBan>> {
  return rest.rpc<BienBan>("bien_ban_boc_tham", runId ? { p_term: termId, p_run: runId } : { p_term: termId });
}

/** Kết quả chia theo nguồn quyết định: bốc thăm chạm tới / vào nhờ bốc thăm / còn lại do dữ liệu (điểm, huy chương, chỗ giữ). */
export type NguonQuyetDinh = { daXep: number; nhoBocTham: number; nhoDuLieu: number; chamBocTham: number; chamBocThamTi: number; nhoBocThamTi: number };

export function nguonQuyetDinh(t: Pick<BienBan["tong"], "n" | "tu_do" | "chua_co" | "cham_boc_tham" | "vao_nho_boc_tham">): NguonQuyetDinh {
  const daXep = Math.max(0, t.n - t.chua_co);
  const nhoBocTham = Math.min(daXep, t.vao_nho_boc_tham);
  return {
    daXep, nhoBocTham, nhoDuLieu: daXep - nhoBocTham, chamBocTham: t.cham_boc_tham,
    chamBocThamTi: tiLe(t.cham_boc_tham, t.n), nhoBocThamTi: tiLe(nhoBocTham, daXep),
  };
}

export type DongPhieu = {
  day_id: string; club_id: string | null; club: string | null; rank: number | null;
  lines: (DongCauLyDo & { club_id: string | null; club: string | null })[];
};
export type Phieu = { ms: string; ten: string; ma: string; lop: string; dong: DongPhieu[] };
export type PhieuGiaiTrinh = {
  term: { id: string; name: string; phase: string };
  pham_vi: "admin" | "han_che";
  buoi: { id: string; label: string }[];
  phieu: Phieu[];
};

export function docPhieu(rest: Rest, termId: string, ms: string | null): Promise<Kq<PhieuGiaiTrinh>> {
  return rest.rpc<PhieuGiaiTrinh>("phieu_giai_trinh", ms ? { p_term: termId, p_ms: ms } : { p_term: termId });
}

const so = new Intl.Collator("vi", { numeric: true, sensitivity: "base" });
/** Phiếu theo lớp rồi tên (máy chủ đã sắp; sắp lại để không phụ thuộc thứ tự của cơ sở dữ liệu). */
export const sapPhieu = (ps: readonly Phieu[]): Phieu[] => [...ps].sort((a, b) => so.compare(a.lop, b.lop) || so.compare(a.ten, b.ten) || so.compare(a.ma, b.ma));

/** Báo cáo tổng hợp một học kỳ. Tỉ lệ tính trên số lượt (một em ở một buổi). */
export type BaoCao = {
  luot: number; soEm: number;
  nv1: number; nv1Ti: number;
  top2: number; top2Ti: number;
  coNv: number; nvSau: number; tuDo: number; tuDoTi: number;
  chuaCo: number; chuaCoTi: number;
  cho: { choXep: number; dangGiu: number; daNhan: number };
  khieuNai: { tong: number; cho: number; dangXem: number; chapNhan: number; tuChoi: number };
  phanHoi: { traLoi: number; coKetQua: number; phanBo: ThongKePhanHoi["phan_bo"]; toiThieu: number } | null;
};

export function baoCaoTongHop(
  cb: Pick<CongBang, "tong" | "theo_hang">, cho: readonly Pick<TongQuanClb, "cho_xep" | "dang_giu" | "da_nhan">[],
  khieuNai: readonly Pick<KhieuNaiAdmin, "trang_thai">[], phanHoi: ThongKePhanHoi | null,
): BaoCao {
  const t = cb.tong;
  const hang = (r: number) => cb.theo_hang.find((x) => x.rank === r)?.n ?? 0;
  const top2 = hang(1) + hang(2);
  const dem = (s: string) => khieuNai.filter((k) => k.trang_thai === s).length;
  return {
    luot: t.n, soEm: t.so_em,
    nv1: t.nv1, nv1Ti: tiLe(t.nv1, t.n),
    top2, top2Ti: tiLe(top2, t.n),
    coNv: t.co_nv, nvSau: nvSau(t), tuDo: t.tu_do, tuDoTi: tiLe(t.tu_do, t.n),
    chuaCo: t.chua_co, chuaCoTi: tiLe(t.chua_co, t.n),
    cho: {
      choXep: cho.reduce((a, c) => a + c.cho_xep, 0), dangGiu: cho.reduce((a, c) => a + c.dang_giu, 0), daNhan: cho.reduce((a, c) => a + c.da_nhan, 0),
    },
    khieuNai: { tong: khieuNai.length, cho: dem("cho"), dangXem: dem("dang_xem"), chapNhan: dem("chap_nhan"), tuChoi: dem("tu_choi") },
    phanHoi: phanHoi ? { traLoi: phanHoi.tra_loi, coKetQua: phanHoi.co_ket_qua, phanBo: phanHoi.phan_bo, toiThieu: phanHoi.toi_thieu } : null,
  };
}
