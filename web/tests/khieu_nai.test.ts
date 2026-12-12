import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { cuaSo, HAN_GIO, LOAI_KHIEU_NAI, noiDungHopLe, TRANG_THAI_KHIEU_NAI, TRANG_THAI_XU_LY } from "@/lib/phan_bo/khieu_nai";
import { LOAI_BIET } from "@/lib/thong_bao/du_lieu";

const MOC = "2026-12-13T00:00:00Z";
const sau = (gio: number) => new Date(new Date(MOC).getTime() + gio * 3600 * 1000);

describe("C4 cửa sổ báo sai dữ liệu", () => {
  it("mở trong 72 giờ đầu APPEAL, đóng đúng mốc", () => {
    expect(HAN_GIO).toBe(72);
    expect(cuaSo("APPEAL", MOC, sau(1))).toEqual({ trangThai: "mo", hetLuc: sau(72) });
    expect(cuaSo("APPEAL", MOC, sau(71.99)).trangThai).toBe("mo");
    expect(cuaSo("APPEAL", MOC, sau(72)).trangThai).toBe("dong");
  });
  it("chưa mở khi mới công bố; đóng ở mọi giai đoạn khác hoặc thiếu mốc", () => {
    expect(cuaSo("PUBLISHED", MOC).trangThai).toBe("chua");
    for (const g of ["MONITORING", "ARCHIVED", "ALLOCATED", "OPEN"]) expect(cuaSo(g, MOC).trangThai).toBe("dong");
    expect(cuaSo("APPEAL", null).trangThai).toBe("dong");
    expect(cuaSo("APPEAL", "không phải ngày").trangThai).toBe("dong");
  });
});

describe("C4 nội dung đơn", () => {
  it("cùng luật với SQL: 10 đến 1000 ký tự sau khi cắt khoảng trắng", () => {
    expect(noiDungHopLe("ngắn")).toBe(false);
    expect(noiDungHopLe("          ")).toBe(false);
    expect(noiDungHopLe("  Điểm em bị ghi thiếu  ")).toBe(true);
    expect(noiDungHopLe("đ".repeat(1000))).toBe(true);
    expect(noiDungHopLe("đ".repeat(1001))).toBe(false);
  });
});

describe("C4 chữ", () => {
  it("mỗi loại và trạng thái có nhãn ở cả hai ngôn ngữ, ở cổng học sinh và trang admin", () => {
    for (const m of [vi, en]) {
      for (const l of LOAI_KHIEU_NAI) {
        expect(m.ketQua.khieuNai.loai[l]).toBeTruthy();
        expect(m.hocKy.khieuNai.loai[l]).toBeTruthy();
      }
      for (const s of TRANG_THAI_KHIEU_NAI) {
        expect(m.ketQua.khieuNai.trangThai[s]).toBeTruthy();
        expect(m.hocKy.khieuNai.trangThai[s]).toBeTruthy();
      }
      for (const s of TRANG_THAI_XU_LY) expect(m.hocKy.khieuNai.nut[s]).toBeTruthy();
      for (const k of ["ngoai_han_khieu_nai", "qua_nhieu_khieu_nai", "khieu_nai_da_luu_tru"] as const) expect(m.hocKy.loi[k]).toBeTruthy();
    }
  });
  it("hai loại thông báo mới được nhận biết và có chữ", () => {
    for (const k of ["khieu_nai_moi", "khieu_nai_tra_loi"] as const) {
      expect(LOAI_BIET).toContain(k);
      expect(vi.thongBao.loai[k]).toContain("{hocKy}");
      expect(en.thongBao.loai[k]).toContain("{hocKy}");
    }
  });
});
