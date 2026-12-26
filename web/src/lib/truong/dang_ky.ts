import type { Kq, Rest } from "@/lib/db/rest";

/**
 * D7: trường tự đăng ký, quản trị nền tảng duyệt. Kiểm tra thật nằm trong hàm SQL (`dang_ky_truong`, `duyet_dang_ky_truong`);
 * phần này chỉ gợi ý đường dẫn từ tên trường và kiểm sơ bộ trước khi gửi.
 */
export const SLUG_DON = /^[a-z0-9][a-z0-9-]{1,62}$/;
export const TRANG_THAI_DON = ["cho", "duyet", "tu_choi", "huy"] as const;
export type TrangThaiDon = (typeof TRANG_THAI_DON)[number];

export type DonTruong = {
  id: string;
  ten_truong: string;
  slug: string;
  tinh: string;
  chuc_vu: string;
  so_hoc_sinh: number;
  ghi_chu: string;
  trang_thai: TrangThaiDon;
  ly_do_tu_choi: string | null;
  created_at: string;
  reviewed_at: string | null;
  org_slug: string | null;
};
export type DonChoPa = DonTruong & { nguoi_nop: { email: string; email_xac_minh: boolean; ten: string } };

/** Gợi ý đường dẫn từ tên trường: bỏ dấu tiếng Việt, chữ thường, nối bằng gạch, tối đa 40 ký tự. */
export function goiYSlug(ten: string): string {
  const s = ten
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  return SLUG_DON.test(s) ? s : "";
}

/** Cùng con số với hàm `dang_ky_truong` (test B6 đọc tệp migration): 3 đơn trong 30 ngày, tính cả đơn đã rút hay bị từ chối. */
export const TOI_DA_DON = 3;
export const SO_NGAY_DON = 30;

/** Còn gửi được mấy đơn; hết thì `moLai` là lúc gửi lại được. */
export function luotGui(don: Pick<DonTruong, "created_at">[], luc: number = Date.now()): { con: number; moLai: Date | null } {
  const han = SO_NGAY_DON * 86_400_000;
  const gan = don.map((d) => Date.parse(d.created_at)).filter((t) => t > luc - han).sort((a, b) => a - b);
  const con = Math.max(0, TOI_DA_DON - gan.length);
  return { con, moLai: con === 0 ? new Date(gan[gan.length - TOI_DA_DON] + han) : null };
}

export type DuLieuDon = { ten: string; slug: string; tinh: string; chucVu: string; soHs: number; ghiChu: string };

/** Kiểm sơ bộ (cùng giới hạn với bảng). Trả null nếu hợp lệ, không thì mã lỗi. */
export function kiemDon(d: DuLieuDon): "du_lieu_sai" | "slug_sai" | null {
  const ten = d.ten.trim();
  if (ten.length < 3 || ten.length > 200) return "du_lieu_sai";
  if (d.tinh.trim().length < 2 || d.tinh.trim().length > 80) return "du_lieu_sai";
  if (d.chucVu.trim().length < 2 || d.chucVu.trim().length > 80) return "du_lieu_sai";
  if (d.ghiChu.length > 1000) return "du_lieu_sai";
  if (!Number.isInteger(d.soHs) || d.soHs < 1 || d.soHs > 20000) return "du_lieu_sai";
  if (!SLUG_DON.test(d.slug.trim().toLowerCase())) return "slug_sai";
  return null;
}

export function guiDon(rest: Rest, d: DuLieuDon): Promise<Kq<{ id: string }>> {
  return rest.rpc("dang_ky_truong", {
    p_ten: d.ten.trim(), p_slug: d.slug.trim().toLowerCase(), p_tinh: d.tinh.trim(), p_chuc_vu: d.chucVu.trim(),
    p_so_hs: d.soHs, p_ghi_chu: d.ghiChu.trim(),
  });
}

export function rutDon(rest: Rest, id: string): Promise<Kq<unknown>> {
  return rest.rpc("huy_dang_ky_truong", { p_id: id });
}

export function docDonCuaToi(rest: Rest): Promise<Kq<DonTruong[]>> {
  return rest.rpc<DonTruong[]>("don_dang_ky_cua_toi", {});
}

export function docDonChoPa(rest: Rest, trangThai: TrangThaiDon | null = "cho"): Promise<Kq<DonChoPa[]>> {
  return rest.rpc<DonChoPa[]>("ds_don_dang_ky", { p_trang_thai: trangThai });
}

export function duyetDon(rest: Rest, id: string, slug: string | null): Promise<Kq<{ org_id: string; slug: string }>> {
  return rest.rpc("duyet_dang_ky_truong", { p_id: id, p_slug: slug });
}

export function tuChoiDon(rest: Rest, id: string, lyDo: string): Promise<Kq<unknown>> {
  return rest.rpc("tu_choi_dang_ky_truong", { p_id: id, p_ly_do: lyDo.trim() });
}
