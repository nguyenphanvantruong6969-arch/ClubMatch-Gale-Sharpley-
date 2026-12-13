/**
 * Giai đoạn của một học kỳ (term) và các điều kiện chuyển (FA_DAA_VISION §3, §4.1–4.3, §9).
 * Thuần, không đụng cơ sở dữ liệu: L2 gọi lại đúng bảng này trong hàm `chuyen_giai_doan`.
 * Mọi lỗi là `{code, params}` (bất biến 6); câu chữ do i18n giữ, không viết ở đây.
 */

export const GIAI_DOAN = [
  "SETUP",
  "PRECHECK",
  "OPEN",
  "CLOSED",
  "DEMAND_REVIEW",
  "ALLOCATED",
  "PUBLISHED",
  "APPEAL",
  "MONITORING",
  "ARCHIVED",
] as const;

export type GiaiDoan = (typeof GIAI_DOAN)[number];
export type LoaiClb = "FREE" | "LIMITED" | "SELECTIVE";

export const GIO_MO_CONG_TOI_THIEU = 5 * 24; // OPEN ≥ 5 ngày (§3)
export const GIO_DEMAND_REVIEW = 48; // §4.3
export const GIO_KHIEU_NAI = 3 * 24; // APPEAL 3 ngày (§9.2)

export interface ClbNguCanh {
  loai: LoaiClb;
  /** FREE: sức chứa tối đa = phòng × số nhóm tối đa; null = mở nhóm không giới hạn. Loại khác: chỉ tiêu. */
  sucChuaToiDa: number | null;
  /** SELECTIVE cần ban quản lý duyệt (`approved_selective`). Loại khác: true. */
  daDuyet: boolean;
  /** SELECTIVE cần thử thách hợp lệ (W4). Loại khác: true. */
  thuThachHopLe: boolean;
}

/**
 * Lưu ý khớp với SQL (`kiem_tra_chuyen`): ở web, `soHocSinhCoHoatDong` của MỌI ngày là TỔNG số học sinh đang học của trường
 * (mỗi buổi em nào cũng phải có chỗ), nên bản SQL, bản TypeScript và câu chữ trên màn hình cùng một nghĩa.
 * Cảnh báo `free_du_bao_vuot_phong` (từ kỳ 2) chưa có bản SQL vì chưa có dữ liệu nhu cầu kỳ trước.
 */
export interface NgayNguCanh {
  ngay: string;
  soHocSinhCoHoatDong: number;
  clb: ClbNguCanh[];
}

export interface NguCanhTerm {
  soNgay: number;
  soClb: number;
  cacNgay: NgayNguCanh[];
  gioMoCong: number;
  gioTrongDemandReview: number;
  coLanXep: boolean;
  gioKhieuNai: number;
  coCLBTuKyTruoc: boolean;
  clbFreeDuBaoVuotPhong: string[];
  /** A5: trường chưa ký thỏa thuận xử lý dữ liệu (organization.data_consent_signed_at rỗng). Không truyền = coi như đã ký (hành vi cũ). */
  chuaKyThoaThuan?: boolean;
}

export interface Loi {
  code: string;
  params: Record<string, string | number>;
}

export interface KetQuaChuyen {
  ok: boolean;
  loi: Loi[];
  canhBao: Loi[];
}

/** Bảng chuyển cho phép: đi tới giai đoạn kế, và PRECHECK → SETUP để sửa phiếu. */
const CHO_PHEP: Record<GiaiDoan, GiaiDoan[]> = {
  SETUP: ["PRECHECK"],
  PRECHECK: ["OPEN", "SETUP"],
  OPEN: ["CLOSED"],
  CLOSED: ["DEMAND_REVIEW"],
  DEMAND_REVIEW: ["ALLOCATED"],
  ALLOCATED: ["PUBLISHED"],
  PUBLISHED: ["APPEAL"],
  APPEAL: ["MONITORING"],
  MONITORING: ["ARCHIVED"],
  ARCHIVED: [],
};

export function chuyenDuoc(tu: GiaiDoan, den: GiaiDoan): boolean {
  return CHO_PHEP[tu].includes(den);
}

function l(code: string, params: Loi["params"] = {}): Loi {
  return { code, params };
}

function sucChuaNgay(n: NgayNguCanh): number {
  let tong = 0;
  for (const c of n.clb) {
    if (c.loai === "FREE" && c.sucChuaToiDa === null) return Number.POSITIVE_INFINITY;
    tong += c.sucChuaToiDa ?? 0;
  }
  return tong;
}

function loiPrecheck(c: NguCanhTerm): Loi[] {
  const loi: Loi[] = [];
  for (const n of c.cacNgay) {
    if (!n.clb.some((x) => x.loai === "FREE")) loi.push(l("ngay_thieu_clb_tu_do", { ngay: n.ngay }));
    const suc = sucChuaNgay(n);
    if (suc < n.soHocSinhCoHoatDong) {
      loi.push(l("ngay_thieu_suc_chua", { ngay: n.ngay, suc_chua: suc, can: n.soHocSinhCoHoatDong }));
    }
    for (const x of n.clb) {
      if (x.loai !== "SELECTIVE") continue;
      if (!x.daDuyet) loi.push(l("tuyen_chon_chua_duyet", { ngay: n.ngay }));
      else if (!x.thuThachHopLe) loi.push(l("tuyen_chon_thieu_thu_thach", { ngay: n.ngay }));
    }
  }
  return loi;
}

/** Kiểm tra một lần chuyển: bảng cho phép trước, rồi các điều kiện của lần chuyển đó. */
export function kiemTraChuyen(tu: GiaiDoan, den: GiaiDoan, c: NguCanhTerm): KetQuaChuyen {
  if (!chuyenDuoc(tu, den)) {
    return { ok: false, loi: [l("chuyen_khong_hop_le", { tu, den })], canhBao: [] };
  }
  const loi: Loi[] = [];
  const canhBao: Loi[] = [];
  const khoa = `${tu}>${den}`;
  if (khoa === "SETUP>PRECHECK") {
    if (c.soNgay < 1) loi.push(l("chua_co_ngay"));
    if (c.soClb < 1) loi.push(l("chua_co_clb"));
  } else if (khoa === "PRECHECK>OPEN") {
    loi.push(...loiPrecheck(c));
    if (c.chuaKyThoaThuan) loi.push(l("chua_ky_thoa_thuan_du_lieu"));
    if (c.coCLBTuKyTruoc && c.clbFreeDuBaoVuotPhong.length > 0) {
      canhBao.push(l("free_du_bao_vuot_phong", { clb: c.clbFreeDuBaoVuotPhong.join(", ") }));
    }
  } else if (khoa === "OPEN>CLOSED") {
    if (c.gioMoCong < GIO_MO_CONG_TOI_THIEU) loi.push(l("cong_mo_chua_du_5_ngay", { gio: c.gioMoCong }));
  } else if (khoa === "DEMAND_REVIEW>ALLOCATED") {
    if (c.gioTrongDemandReview < GIO_DEMAND_REVIEW) {
      loi.push(l("demand_review_chua_du_48_gio", { gio: c.gioTrongDemandReview }));
    }
  } else if (khoa === "ALLOCATED>PUBLISHED") {
    if (!c.coLanXep) loi.push(l("chua_co_lan_xep"));
  } else if (khoa === "APPEAL>MONITORING") {
    if (c.gioKhieuNai < GIO_KHIEU_NAI) loi.push(l("khieu_nai_chua_du_3_ngay", { gio: c.gioKhieuNai }));
  }
  return { ok: loi.length === 0, loi, canhBao };
}
