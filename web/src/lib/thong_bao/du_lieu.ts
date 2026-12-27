import type { Kq, Rest } from "@/lib/db/rest";

/**
 * B2: thông báo trong ứng dụng (kênh chính). `thong_bao_cua_toi` tự tạo nhắc hạn của chính người gọi rồi trả số chưa đọc và
 * các thông báo mới nhất; RLS/hàm SQL chỉ cho thấy thông báo của mình.
 */
export type LoaiThongBao = "bien_nhan_nop" | "nhac_han_48h" | "nhac_han_6h" | "nhac_dang_ky" | "ket_qua_cong_bo"
  | "khieu_nai_moi" | "khieu_nai_tra_loi" | "danh_sach_san_sang" | "moi_vao_clb" | "loi_moi_huy"
  | "vang_canh_bao" | "tra_cho_vang" | "phu_huynh_lien_ket" | "phu_huynh_bo_lien_ket" | "truong_dang_ky_moi" | "truong_duoc_duyet" | "truong_bi_tu_choi" | "vong_2_mo" | "vong_2_ket_qua" | "khao_sat_tuan3"
  | "co_hoi_2_mo" | "co_hoi_2_ket_qua" | "co_hoi_2_roi_clb" | "co_hoi_2_vao_clb" | "co_hoi_2_con" | "doi_cho_tay" | "thong_bao_clb"
  | "dang_nhap_thiet_bi_moi" | "cach_dang_nhap_moi" | "cap_lai_ma" | "passkey_them" | "passkey_go" | "passkey_ma" | "passkey_ma_dang_ky" | "passkey_dat_lai" | "ban_can_su" | "nhap_thong_bao_clb" | "su_kien_de_xuat" | "su_kien_duyet" | "su_kien_moi" | "su_kien_huy" | "ngay_nghi" | "ngay_nghi_huy";
export const LOAI_BIET: readonly LoaiThongBao[] = [
  "bien_nhan_nop", "nhac_han_48h", "nhac_han_6h", "nhac_dang_ky", "ket_qua_cong_bo", "khieu_nai_moi", "khieu_nai_tra_loi",
  "danh_sach_san_sang", "moi_vao_clb", "loi_moi_huy", "vang_canh_bao", "tra_cho_vang", "phu_huynh_lien_ket", "phu_huynh_bo_lien_ket",
  "truong_dang_ky_moi", "truong_duoc_duyet", "truong_bi_tu_choi", "vong_2_mo", "vong_2_ket_qua", "khao_sat_tuan3",
  "co_hoi_2_mo", "co_hoi_2_ket_qua", "co_hoi_2_roi_clb", "co_hoi_2_vao_clb", "co_hoi_2_con", "doi_cho_tay", "thong_bao_clb",
  "dang_nhap_thiet_bi_moi", "cach_dang_nhap_moi", "cap_lai_ma", "passkey_them", "passkey_go", "passkey_ma", "passkey_ma_dang_ky", "passkey_dat_lai", "ban_can_su", "nhap_thong_bao_clb", "su_kien_de_xuat", "su_kien_duyet", "su_kien_moi", "su_kien_huy", "ngay_nghi", "ngay_nghi_huy",
];

export type MucThongBao = {
  id: string;
  kind: string;
  payload: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
  term_name: string | null;
  org_slug: string | null;
  org_name: string | null;
};
export type HopThu = { chua_doc: number; muc: MucThongBao[] };

export const GIOI_HAN_TRANG = 50;

export function docThongBao(rest: Rest, gioiHan = GIOI_HAN_TRANG): Promise<Kq<HopThu>> {
  return rest.rpc<HopThu>("thong_bao_cua_toi", { p_gioi_han: Math.max(0, Math.min(100, Math.trunc(gioiHan))) });
}

export function danhDauDaDoc(rest: Rest, id: string | null = null): Promise<Kq<{ da_doc: number }>> {
  return rest.rpc<{ da_doc: number }>("danh_dau_da_doc", { p_id: id });
}

/** Khoá dịch (trong namespace `thongBao.loai`) cho một thông báo; loại lạ thì dùng câu chung. */
export function khoaNoiDung(kind: string): string {
  return (LOAI_BIET as readonly string[]).includes(kind) ? kind : "khac";
}

/** Tham số hiển thị: tên học kỳ (rỗng nếu không có) và số lần lưu của biên nhận. */
export function thamSoNoiDung(m: Pick<MucThongBao, "payload" | "term_name">): { hocKy: string; lan: number; nghi?: { ten: string; tu: string; den: string } } {
  const v = Number(m.payload?.version);
  const { ten, tu, den } = m.payload ?? {};
  const ngay = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x);
  return {
    hocKy: (m.term_name ?? "").slice(0, 120), lan: Number.isFinite(v) && v > 0 ? Math.trunc(v) : 1,
    // NC1: tin ngày nghỉ chung kèm tên đợt nghỉ và khoảng ngày.
    ...(ngay(tu) && ngay(den) && { nghi: { ten: typeof ten === "string" ? ten.slice(0, 100) : "", tu, den } }),
  };
}

/** Số trên chuông: quá 99 thì hiện "99+". */
export function nhanSo(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "";
  return n > 99 ? "99+" : String(Math.trunc(n));
}
