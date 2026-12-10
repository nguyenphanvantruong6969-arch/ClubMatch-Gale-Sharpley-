/** Mã lỗi thử thách -> câu chữ: thêm "Câu số N" khi lỗi có `vi_tri`, và dịch tên độ khó trong `ngan_hang_thieu`. Thuần. */
import { moTaLoi, type Dich } from "../hoc_ky/loi";
import type { Loi } from "../supabase/rest";

/**
 * @param hh bộ dịch `hocKy` (lỗi); @param t bộ dịch `thuThach` (nhãn). `coMa` kiểm khoá lỗi có tồn tại.
 */
export function moTaLoiThuThach(hh: Dich, t: Dich, l: Loi, coMa: (khoa: string) => boolean): string {
  const params = { ...l.params };
  const dk = params.do_kho;
  if (dk === "easy" || dk === "medium" || dk === "hard") params.do_kho = t(`doKho.${dk}`);
  else if (dk === "upload") params.do_kho = t("loaiThuThach.MEDIA");
  const mota = moTaLoi(hh, { code: l.code, params }, coMa);
  const vt = l.params.vi_tri;
  return typeof vt === "number" || typeof vt === "string" ? t("soan.loiCauSo", { vi_tri: vt, loi: mota }) : mota;
}
