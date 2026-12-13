import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { chuanHoaLyDo, LY_DO_TOI_DA } from "../src/lib/che_do/chi_doc";
import { docFlash } from "../src/lib/portal/dieu_huong";

describe("A6: chế độ chỉ đọc", () => {
  it("lý do: gọn khoảng trắng, rỗng là không có, quá dài là sai", () => {
    expect(chuanHoaLyDo("  Bảo trì   đến 22:00 ")).toBe("Bảo trì đến 22:00");
    expect(chuanHoaLyDo("   ")).toBe("");
    expect(chuanHoaLyDo("x".repeat(LY_DO_TOI_DA))).toHaveLength(LY_DO_TOI_DA);
    expect(chuanHoaLyDo("x".repeat(LY_DO_TOI_DA + 1))).toBeNull();
  });
  it("lỗi CSDL và thông báo thành công có câu chữ ở cả hai ngôn ngữ", () => {
    expect(vi.hocKy.loi.che_do_chi_doc).toBeTruthy();
    expect(en.hocKy.loi.che_do_chi_doc).toBeTruthy();
    for (const ok of ["daBatChiDoc", "daTatChiDoc"]) {
      expect(docFlash({ ok })).toMatchObject({ ok });
      expect((vi.hocKy.chiTiet as unknown as Record<string, string>)[ok]).toBeTruthy();
      expect((en.hocKy.chiTiet as unknown as Record<string, string>)[ok]).toBeTruthy();
    }
  });
  it("hai ngôn ngữ cùng bộ khoá", () => {
    expect(Object.keys(vi.chiDoc).sort()).toEqual(Object.keys(en.chiDoc).sort());
  });
});
