/** Đường dẫn và thông báo qua URL cho các trang cổng (admin/giáo viên): không cần JavaScript, bấm "quay lại" vẫn đúng. */
import { DEFAULT_LOCALE } from "@/i18n/config";
import type { Loi } from "@/lib/db/rest";

export const SLUG = /^[a-z0-9][a-z0-9-]{1,62}$/;
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Tiếng Việt không có tiền tố; tiếng khác có `/en`. */
export function hrefCong(locale: string, duong: string): string {
  return locale === DEFAULT_LOCALE ? duong : `/${locale}${duong}`;
}

export type Flash = { ok: string; params: Record<string, string | number> } | { loi: Loi } | null;

const OK_HOP_LE = new Set(["ketQuaTao", "ketQuaSaoChep", "ketQuaChuyen", "ketQuaLuu", "daThemBuoiHk", "daXoaBuoiHk", "daThemClb", "daDuyetClb", "daGanGv", "daGoGv", "daTaoNhom", "daDatClbNhom", "daThemVaoNhom", "daBotKhoiNhom", "ketQuaNhac", "daYeuCauXoa", "daHuyXoa", "daMoKhoa", "daDongMoKhoa", "daGanNguoiCham", "daChamBai", "thuThachDaLuu", "cauDaLuu", "cauDaXoa", "daNhap", "thuThachDaXoa", "daKyThoaThuan", "tvDaDuyet", "tvDaTuChoi", "tvDaTaoMa", "tvDaXoaMa", "tvDaLuuTenMien", "daBatChiDoc", "daTatChiDoc", "tvDaLuuLop", "daXepThu", "daChonLanXep", "daGuiPhanHoi", "daGuiKhieuNai", "daXuLyKhieuNai", "daNhanLoiMoi", "daTuChoiLoiMoi", "daTraCho", "daMoiTiepTheo", "daLuuDiemDanh", "daTraChoDoVang", "daLuuLich", "daTaoMaPhuHuynh", "daHuyMaPhuHuynh", "daGoLienKet", "daLienKetCon", "daGuiDonTruong", "daRutDonTruong", "daDuyetTruong", "daTuChoiTruong", "daGuiVong2", "daMoVong2", "daDongVong2", "daXepVong2", "daCongBoVong2", "daGuiKhaoSat", "daDoiChoTay", "daBoChoTay", "daDangThongBao", "daXoaThongBao", "daTangCho", "daThemBanGiao", "daSuaBanGiao", "daXoaBanGiao", "daNoiHoSo", "daTachHoSo", "daGhiBuoi", "daBaoNghi", "daMoLaiBuoi", "daGoNghi", "daDoiPhong", "buoiKhongDoi", "daDatBanCanSu", "daBoBanCanSu", "daGuiNhap", "daBoNhap", "daXacNhanThamGia", "daHuyXacNhan", "daDeXuatSuKien", "daDuyetSuKien", "daTuChoiSuKien", "daHuySuKien", "daTongKet", "daDangKySuKien", "daHuyDangKy", "daXoaBuoi", "daLuuGioiThieu", "daLuuChuDe", "daBatXemTruoc", "daTatXemTruoc", "daThemNgayNghi", "daGoNgayNghi", "daBaoNgayNghi", "daDongPhien", "daLuuHan"]);

/** Tên tham số trong câu chữ có cả chữ hoa (`giaiDoan`). Bỏ mất một tham số thì trang in ra mã thô của câu (SL1). */
const TEN_THAM_SO = /^[a-zA-Z][a-zA-Z0-9_]{0,23}$/;

function thamSo(p: unknown): Record<string, string | number> {
  const ra: Record<string, string | number> = {};
  if (typeof p !== "string" || p.length > 600) return ra;
  try {
    const o = JSON.parse(p) as Record<string, unknown>;
    for (const [k, v] of Object.entries(o)) {
      if (TEN_THAM_SO.test(k) && (typeof v === "string" || typeof v === "number")) ra[k] = typeof v === "string" ? v.slice(0, 120) : v;
    }
  } catch {
    /* tham số hỏng: bỏ qua */
  }
  return ra;
}

/** Đọc `?ok=...` / `?loi=...&p={...}` từ URL (chỉ nhận khoá hợp lệ). */
export function docFlash(sp: Record<string, string | string[] | undefined>): Flash {
  const g = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const ok = g("ok");
  if (ok && OK_HOP_LE.has(ok)) return { ok, params: thamSo(g("p")) };
  const loi = g("loi");
  if (loi && /^[a-z_0-9]{1,60}$/.test(loi)) return { loi: { code: loi, params: thamSo(g("p")) } };
  return null;
}

export function urlVoiFlash(goc: string, f: { ok: string; params?: object } | { loi: Loi }): string {
  const q = new URLSearchParams();
  if ("ok" in f) {
    q.set("ok", f.ok);
    if (f.params && Object.keys(f.params).length) q.set("p", JSON.stringify(f.params));
  } else {
    q.set("loi", f.loi.code);
    if (Object.keys(f.loi.params).length) q.set("p", JSON.stringify(f.loi.params));
  }
  return `${goc}?${q.toString()}`;
}
