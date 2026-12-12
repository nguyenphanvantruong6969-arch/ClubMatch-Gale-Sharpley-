import { describe, expect, it } from "vitest";
import {
  GIAI_DOAN,
  chuyenDuoc,
  kiemTraChuyen,
  type NguCanhTerm,
} from "../src/lib/hoc_ky/giai_doan";

const tot: NguCanhTerm = {
  soNgay: 2,
  soClb: 4,
  cacNgay: [
    { ngay: "T2", soHocSinhCoHoatDong: 100, clb: [
      { loai: "FREE", sucChuaToiDa: null, daDuyet: true, thuThachHopLe: true },
      { loai: "LIMITED", sucChuaToiDa: 40, daDuyet: true, thuThachHopLe: true },
    ] },
    { ngay: "T3", soHocSinhCoHoatDong: 100, clb: [
      { loai: "FREE", sucChuaToiDa: 120, daDuyet: true, thuThachHopLe: true },
      { loai: "SELECTIVE", sucChuaToiDa: 20, daDuyet: true, thuThachHopLe: true },
    ] },
  ],
  gioMoCong: 24 * 6,
  gioTrongDemandReview: 48,
  coLanXep: true,
  gioKhieuNai: 72,
  coCLBTuKyTruoc: false,
  clbFreeDuBaoVuotPhong: [],
};

const ma = (r: ReturnType<typeof kiemTraChuyen>) => r.loi.map((l) => l.code).sort();

describe("bảng chuyển giai đoạn", () => {
  it("có đủ 10 giai đoạn đúng thứ tự", () => {
    expect(GIAI_DOAN).toEqual([
      "SETUP", "PRECHECK", "OPEN", "CLOSED", "DEMAND_REVIEW",
      "ALLOCATED", "PUBLISHED", "APPEAL", "MONITORING", "ARCHIVED",
    ]);
  });

  it("chỉ cho đi tới giai đoạn kế, trừ PRECHECK → SETUP (sửa lại)", () => {
    for (const a of GIAI_DOAN) {
      for (const b of GIAI_DOAN) {
        const i = GIAI_DOAN.indexOf(a);
        const j = GIAI_DOAN.indexOf(b);
        const dung = j === i + 1 || (a === "PRECHECK" && b === "SETUP");
        expect(chuyenDuoc(a, b), `${a} → ${b}`).toBe(dung);
      }
    }
  });

  it("chuyển không có trong bảng bị từ chối bằng mã chuyen_khong_hop_le", () => {
    const r = kiemTraChuyen("SETUP", "OPEN", tot);
    expect(r.ok).toBe(false);
    expect(ma(r)).toEqual(["chuyen_khong_hop_le"]);
  });

  it("ARCHIVED là giai đoạn cuối", () => {
    for (const b of GIAI_DOAN) expect(chuyenDuoc("ARCHIVED", b)).toBe(false);
  });
});

describe("SETUP → PRECHECK", () => {
  it("cần ít nhất một ngày và một CLB", () => {
    expect(kiemTraChuyen("SETUP", "PRECHECK", tot).ok).toBe(true);
    expect(ma(kiemTraChuyen("SETUP", "PRECHECK", { ...tot, soNgay: 0 }))).toContain("chua_co_ngay");
    expect(ma(kiemTraChuyen("SETUP", "PRECHECK", { ...tot, soClb: 0 }))).toContain("chua_co_clb");
  });
});

describe("PRECHECK → OPEN (FA_DAA_VISION §4.2)", () => {
  it("hợp lệ khi đủ điều kiện", () => {
    const r = kiemTraChuyen("PRECHECK", "OPEN", tot);
    expect(r.ok).toBe(true);
    expect(r.loi).toEqual([]);
  });

  it("A5: trường chưa ký thỏa thuận dữ liệu thì chưa mở được, lỗi nằm sau các lỗi kiểm tra", () => {
    const c = structuredClone(tot);
    c.chuaKyThoaThuan = true;
    c.cacNgay[0].clb = c.cacNgay[0].clb.filter((x) => x.loai !== "FREE");
    c.cacNgay[0].soHocSinhCoHoatDong = 30;
    const r = kiemTraChuyen("PRECHECK", "OPEN", c);
    expect(r.ok).toBe(false);
    expect(r.loi.map((l) => l.code)).toEqual(["ngay_thieu_clb_tu_do", "chua_ky_thoa_thuan_du_lieu"]);
    expect(kiemTraChuyen("PRECHECK", "OPEN", { ...tot, chuaKyThoaThuan: false }).ok).toBe(true);
  });

  it("A5: chỉ chặn PRECHECK → OPEN, không chặn bước khác", () => {
    expect(kiemTraChuyen("SETUP", "PRECHECK", { ...tot, chuaKyThoaThuan: true }).ok).toBe(true);
  });

  it("mỗi ngày phải có ít nhất 1 CLB Tự do", () => {
    const c = structuredClone(tot);
    c.cacNgay[0].clb = c.cacNgay[0].clb.filter((x) => x.loai !== "FREE");
    c.cacNgay[0].soHocSinhCoHoatDong = 30; // vẫn vừa sức chứa 40, chỉ thiếu CLB Tự do
    const r = kiemTraChuyen("PRECHECK", "OPEN", c);
    expect(ma(r)).toEqual(["ngay_thieu_clb_tu_do"]);
    expect(r.loi[0].params).toEqual({ ngay: "T2" });
  });

  it("tổng sức chứa mỗi ngày phải đủ số học sinh có hoạt động", () => {
    const c = structuredClone(tot);
    c.cacNgay[0].soHocSinhCoHoatDong = 200; // 40 (LIMITED) + vô hạn (FREE) → đủ
    expect(kiemTraChuyen("PRECHECK", "OPEN", c).ok).toBe(true);
    c.cacNgay[1].clb[0].sucChuaToiDa = 50; // 50 + 20 = 70 < 100
    const r = kiemTraChuyen("PRECHECK", "OPEN", c);
    expect(ma(r)).toEqual(["ngay_thieu_suc_chua"]);
    expect(r.loi[0].params).toEqual({ ngay: "T3", suc_chua: 70, can: 100 });
  });

  it("FREE không giới hạn nhóm (null) thì sức chứa vô hạn", () => {
    const c = structuredClone(tot);
    c.cacNgay[0].soHocSinhCoHoatDong = 100000;
    expect(kiemTraChuyen("PRECHECK", "OPEN", c).ok).toBe(true);
  });

  it("CLB Tuyển chọn phải có thử thách hợp lệ và đã được duyệt", () => {
    const c = structuredClone(tot);
    c.cacNgay[1].clb[1].daDuyet = false;
    expect(ma(kiemTraChuyen("PRECHECK", "OPEN", c))).toEqual(["tuyen_chon_chua_duyet"]);
    c.cacNgay[1].clb[1].daDuyet = true;
    c.cacNgay[1].clb[1].thuThachHopLe = false;
    expect(ma(kiemTraChuyen("PRECHECK", "OPEN", c))).toEqual(["tuyen_chon_thieu_thu_thach"]);
  });

  it("nhiều lỗi cùng lúc đều được liệt kê", () => {
    const c = structuredClone(tot);
    c.cacNgay[0].clb = [];
    c.cacNgay[0].soHocSinhCoHoatDong = 0;
    c.cacNgay[1].clb[1].daDuyet = false;
    expect(ma(kiemTraChuyen("PRECHECK", "OPEN", c))).toEqual([
      "ngay_thieu_clb_tu_do", "tuyen_chon_chua_duyet",
    ]);
  });

  it("từ kỳ 2: CLB Tự do dự báo vượt phòng chỉ là cảnh báo, không chặn", () => {
    const c = { ...tot, coCLBTuKyTruoc: true, clbFreeDuBaoVuotPhong: ["CLB003"] };
    const r = kiemTraChuyen("PRECHECK", "OPEN", c);
    expect(r.ok).toBe(true);
    expect(r.canhBao.map((x) => x.code)).toEqual(["free_du_bao_vuot_phong"]);
  });
});

describe("các chuyển còn lại", () => {
  it("OPEN → CLOSED: cổng mở ít nhất 5 ngày", () => {
    expect(kiemTraChuyen("OPEN", "CLOSED", { ...tot, gioMoCong: 24 * 5 }).ok).toBe(true);
    const r = kiemTraChuyen("OPEN", "CLOSED", { ...tot, gioMoCong: 24 * 4 });
    expect(ma(r)).toEqual(["cong_mo_chua_du_5_ngay"]);
  });

  it("CLOSED → DEMAND_REVIEW không cần điều kiện", () => {
    expect(kiemTraChuyen("CLOSED", "DEMAND_REVIEW", tot).ok).toBe(true);
  });

  it("DEMAND_REVIEW → ALLOCATED: đủ 48 giờ", () => {
    expect(kiemTraChuyen("DEMAND_REVIEW", "ALLOCATED", tot).ok).toBe(true);
    const r = kiemTraChuyen("DEMAND_REVIEW", "ALLOCATED", { ...tot, gioTrongDemandReview: 47 });
    expect(ma(r)).toEqual(["demand_review_chua_du_48_gio"]);
  });

  it("ALLOCATED → PUBLISHED: phải có một lần xếp", () => {
    expect(ma(kiemTraChuyen("ALLOCATED", "PUBLISHED", { ...tot, coLanXep: false }))).toEqual(["chua_co_lan_xep"]);
    expect(kiemTraChuyen("ALLOCATED", "PUBLISHED", tot).ok).toBe(true);
  });

  it("PUBLISHED → APPEAL không cần điều kiện", () => {
    expect(kiemTraChuyen("PUBLISHED", "APPEAL", tot).ok).toBe(true);
  });

  it("APPEAL → MONITORING: khiếu nại đủ 3 ngày", () => {
    expect(ma(kiemTraChuyen("APPEAL", "MONITORING", { ...tot, gioKhieuNai: 71 }))).toEqual(["khieu_nai_chua_du_3_ngay"]);
    expect(kiemTraChuyen("APPEAL", "MONITORING", tot).ok).toBe(true);
  });

  it("MONITORING → ARCHIVED không cần điều kiện", () => {
    expect(kiemTraChuyen("MONITORING", "ARCHIVED", tot).ok).toBe(true);
  });

  it("PRECHECK → SETUP luôn được (sửa lại phiếu)", () => {
    expect(kiemTraChuyen("PRECHECK", "SETUP", { ...tot, soNgay: 0, soClb: 0 }).ok).toBe(true);
  });
});
