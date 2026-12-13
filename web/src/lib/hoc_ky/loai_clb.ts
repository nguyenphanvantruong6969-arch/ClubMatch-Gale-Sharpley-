/**
 * Phiếu thiết lập CLB (5 câu hỏi) → loại CLB tự động (FA_DAA_VISION §4.1). Thuần, không đụng cơ sở dữ liệu.
 * Luật điểm sàn cùng với kiosk: số nguyên 0–10 (`so_nhap.kiem_thuoc_tinh`), nên Sổ nhập xuất ra không bị từ chối.
 */
import { GIAI_DOAN, type GiaiDoan, type Loi, type LoaiClb } from "./giai_doan";

export type LoaiThuThach = "TRAC_NGHIEM" | "VIDEO" | "ANH";

export interface PhieuThietLap {
  /** Câu 1: ngày, giờ, địa điểm sinh hoạt (văn bản tự do). */
  lichSinhHoat: string;
  /** Câu 2: có mở thêm nhóm được nếu đông không. */
  moNhom: boolean;
  /** Câu 2 = không: số chỗ tối đa. */
  sucChuaToiDa: number | null;
  /** Câu 2 = không: lý do (phòng / dụng cụ / người hướng dẫn). */
  lyDoGioiHan: string;
  /** Câu 2 = có: sức chứa phòng của mỗi nhóm. */
  sucChuaPhong?: number | null;
  /** Câu 3: số thành viên tối thiểu để CLB hoạt động. */
  soThanhVienToiThieu: number;
  /** Câu 4: có cần kỹ năng tối thiểu không. */
  canKyNang: boolean;
  loaiThuThach?: LoaiThuThach;
  /** Mốc tối thiểu, thang 10, số nguyên. */
  diemSan?: number;
}

export interface KetQuaPhanLoai {
  ok: boolean;
  loai: LoaiClb | null;
  /** Mã lý do hiển thị cạnh loại tự động ("vì sao CLB của thầy/cô là loại này"). */
  lyDo: string | null;
  /** Chỉ tiêu: FREE = null (không giới hạn), loại khác = số chỗ tối đa. */
  chiTieu: number | null;
  diemSan: number | null;
  /** SELECTIVE cần ban quản lý duyệt trước khi mở cổng. */
  canDuyet: boolean;
  loi: Loi[];
}

const nguyenDuong = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v > 0;

function loi(code: string): Loi {
  return { code, params: {} };
}

export function phanLoai(p: PhieuThietLap): KetQuaPhanLoai {
  const e: Loi[] = [];
  if (!nguyenDuong(p.soThanhVienToiThieu)) e.push(loi("thanh_vien_toi_thieu_sai"));

  let ra: Pick<KetQuaPhanLoai, "loai" | "lyDo" | "chiTieu" | "diemSan" | "canDuyet">;
  if (p.moNhom) {
    if (!nguyenDuong(p.sucChuaPhong)) e.push(loi("thieu_suc_chua_phong"));
    ra = { loai: "FREE", lyDo: "mo_nhom_duoc", chiTieu: null, diemSan: null, canDuyet: false };
  } else {
    if (!nguyenDuong(p.sucChuaToiDa)) e.push(loi("thieu_so_cho"));
    if (!p.lyDoGioiHan || !p.lyDoGioiHan.trim()) e.push(loi("thieu_ly_do_gioi_han"));
    const cho = nguyenDuong(p.sucChuaToiDa) ? p.sucChuaToiDa : null;
    if (!p.canKyNang) {
      ra = { loai: "LIMITED", lyDo: "co_gioi_han_khong_ky_nang", chiTieu: cho, diemSan: null, canDuyet: false };
    } else {
      if (!p.loaiThuThach) e.push(loi("thieu_loai_thu_thach"));
      const s = p.diemSan;
      const sanDung = typeof s === "number" && Number.isInteger(s) && s >= 0 && s <= 10;
      if (!sanDung) e.push(loi("diem_san_sai"));
      ra = { loai: "SELECTIVE", lyDo: "co_gioi_han_can_ky_nang", chiTieu: cho, diemSan: sanDung ? s : null, canDuyet: true };
    }
  }
  return e.length ? { ok: false, ...ra, loi: e } : { ok: true, ...ra, loi: [] };
}

/** Loại CLB khoá từ OPEN, không đổi giữa chừng (§4.1). L2 dựng trigger từ đúng quy tắc này. */
export function loaiBiKhoa(giaiDoan: GiaiDoan): boolean {
  return GIAI_DOAN.indexOf(giaiDoan) >= GIAI_DOAN.indexOf("OPEN");
}

/** Giáo viên không nộp phiếu trước hạn → LIMITED với số chỗ kỳ trước hoặc giá trị admin nhập; không có cả hai → null. */
export function loaiMacDinhKhongNop(x: {
  chiTieuKyTruoc: number | null;
  adminNhap: number | null;
}): { loai: "LIMITED"; chiTieu: number } | null {
  const chiTieu = x.adminNhap ?? x.chiTieuKyTruoc;
  return chiTieu === null ? null : { loai: "LIMITED", chiTieu };
}
