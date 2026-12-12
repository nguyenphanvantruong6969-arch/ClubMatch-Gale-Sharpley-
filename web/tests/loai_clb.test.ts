import { describe, expect, it } from "vitest";
import {
  loaiMacDinhKhongNop,
  loaiBiKhoa,
  phanLoai,
  type PhieuThietLap,
} from "../src/lib/hoc_ky/loai_clb";

const phieu = (p: Partial<PhieuThietLap> = {}): PhieuThietLap => ({
  lichSinhHoat: "Thứ Hai, 15:30, phòng A1",
  moNhom: false,
  sucChuaToiDa: 30,
  lyDoGioiHan: "phòng",
  soThanhVienToiThieu: 10,
  canKyNang: false,
  ...p,
});

describe("phân loại tự động (FA_DAA_VISION §4.1)", () => {
  it("câu 2 = có → FREE, không giới hạn chỗ, cần sức chứa phòng mỗi nhóm", () => {
    const r = phanLoai(phieu({ moNhom: true, sucChuaToiDa: null, sucChuaPhong: 35 }));
    expect(r.ok).toBe(true);
    expect(r.loai).toBe("FREE");
    expect(r.lyDo).toBe("mo_nhom_duoc");
    expect(r.chiTieu).toBeNull();
  });

  it("câu 2 = không, câu 4 = không → LIMITED", () => {
    const r = phanLoai(phieu());
    expect(r.loai).toBe("LIMITED");
    expect(r.lyDo).toBe("co_gioi_han_khong_ky_nang");
    expect(r.chiTieu).toBe(30);
  });

  it("câu 2 = không, câu 4 = có → SELECTIVE, cần duyệt", () => {
    const r = phanLoai(phieu({ canKyNang: true, loaiThuThach: "TRAC_NGHIEM", diemSan: 6 }));
    expect(r.ok).toBe(true);
    expect(r.loai).toBe("SELECTIVE");
    expect(r.canDuyet).toBe(true);
    expect(r.diemSan).toBe(6);
  });

  it("FREE bỏ qua câu 4 (không cần thử thách)", () => {
    const r = phanLoai(phieu({ moNhom: true, sucChuaToiDa: null, sucChuaPhong: 30, canKyNang: true }));
    expect(r.loai).toBe("FREE");
  });

  it("CLB bị giới hạn thật không được khai FREE: FREE cần sức chứa phòng, không có thì lỗi", () => {
    const r = phanLoai(phieu({ moNhom: true, sucChuaToiDa: null }));
    expect(r.ok).toBe(false);
    expect(r.loi.map((x) => x.code)).toContain("thieu_suc_chua_phong");
  });

  it("không mở nhóm thì cần số chỗ tối đa nguyên dương và lý do", () => {
    expect(phanLoai(phieu({ sucChuaToiDa: null })).loi.map((x) => x.code)).toContain("thieu_so_cho");
    expect(phanLoai(phieu({ sucChuaToiDa: 0 })).loi.map((x) => x.code)).toContain("thieu_so_cho");
    expect(phanLoai(phieu({ sucChuaToiDa: 2.5 })).loi.map((x) => x.code)).toContain("thieu_so_cho");
    expect(phanLoai(phieu({ lyDoGioiHan: "  " })).loi.map((x) => x.code)).toContain("thieu_ly_do_gioi_han");
  });

  it("SELECTIVE cần loại thử thách và mốc là SỐ NGUYÊN 0–10 (cùng luật so_nhap.kiem_thuoc_tinh)", () => {
    const co = { canKyNang: true, loaiThuThach: "VIDEO" as const };
    expect(phanLoai(phieu({ ...co, diemSan: 0 })).ok).toBe(true);
    expect(phanLoai(phieu({ ...co, diemSan: 10 })).ok).toBe(true);
    for (const x of [undefined, -1, 11, 5.5]) {
      expect(phanLoai(phieu({ ...co, diemSan: x })).loi.map((e) => e.code), String(x)).toContain("diem_san_sai");
    }
    expect(phanLoai(phieu({ canKyNang: true, diemSan: 5 })).loi.map((e) => e.code)).toContain("thieu_loai_thu_thach");
  });

  it("số thành viên tối thiểu là số nguyên dương", () => {
    expect(phanLoai(phieu({ soThanhVienToiThieu: 0 })).loi.map((x) => x.code)).toContain("thanh_vien_toi_thieu_sai");
  });

  it("lỗi trả dạng {code, params}", () => {
    const r = phanLoai(phieu({ sucChuaToiDa: null }));
    expect(r.loi[0]).toEqual({ code: "thieu_so_cho", params: {} });
  });
});

describe("khoá loại CLB", () => {
  it("loại khoá từ OPEN trở đi", () => {
    expect(loaiBiKhoa("SETUP")).toBe(false);
    expect(loaiBiKhoa("PRECHECK")).toBe(false);
    for (const g of ["OPEN", "CLOSED", "DEMAND_REVIEW", "ALLOCATED", "PUBLISHED", "APPEAL", "MONITORING", "ARCHIVED"] as const) {
      expect(loaiBiKhoa(g), g).toBe(true);
    }
  });
});

describe("giáo viên không nộp phiếu", () => {
  it("mặc định LIMITED với số chỗ kỳ trước, hoặc giá trị admin nhập", () => {
    expect(loaiMacDinhKhongNop({ chiTieuKyTruoc: 25, adminNhap: null })).toEqual({ loai: "LIMITED", chiTieu: 25 });
    expect(loaiMacDinhKhongNop({ chiTieuKyTruoc: 25, adminNhap: 40 })).toEqual({ loai: "LIMITED", chiTieu: 40 });
    expect(loaiMacDinhKhongNop({ chiTieuKyTruoc: null, adminNhap: null })).toBeNull();
  });
});
