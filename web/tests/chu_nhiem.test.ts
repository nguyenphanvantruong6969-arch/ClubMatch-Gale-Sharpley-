import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { chonHocKy, conPhaiNhac, phanTram, tachLop, type HocSinhLop } from "../src/lib/chu_nhiem/du_lieu";
import { docFlash } from "../src/lib/portal/dieu_huong";

describe("B1: lớp chủ nhiệm", () => {
  it("tách lớp theo phẩy, chấm phẩy, xuống dòng; bỏ trùng; sắp theo số", () => {
    expect(tachLop(" 10A2, 10A10;10A1\n10A2 ,, ")).toEqual(["10A1", "10A2", "10A10"]);
    expect(tachLop("   ")).toEqual([]);
  });
  it("chọn học kỳ: theo tham số, rồi kỳ đang mở, rồi kỳ đã qua cổng, rồi kỳ mới nhất", () => {
    const ds = [
      { id: "s", phase: "SETUP" as const }, { id: "c", phase: "CLOSED" as const }, { id: "o", phase: "OPEN" as const },
    ];
    expect(chonHocKy(ds, "c")?.id).toBe("c");
    expect(chonHocKy(ds, "khong-co")?.id).toBe("o");
    expect(chonHocKy(ds.filter((h) => h.id !== "o"))?.id).toBe("c");
    expect(chonHocKy([{ id: "s", phase: "SETUP" as const }])?.id).toBe("s");
    expect(chonHocKy([])).toBeUndefined();
  });
  it("chỉ nhắc em chưa nộp (chưa mở và đang làm dở)", () => {
    const hs: HocSinhLop[] = [
      { lop: "10A1", ten: "A", ma: "1", trang_thai: "chua", luc: null },
      { lop: "10A1", ten: "B", ma: "2", trang_thai: "nhap", luc: null },
      { lop: "10A1", ten: "C", ma: "3", trang_thai: "da_nop", luc: "2026-12-13T01:00:00Z" },
    ];
    expect(conPhaiNhac(hs).map((h) => h.ma)).toEqual(["1", "2"]);
  });
  it("phần trăm làm tròn xuống, lớp rỗng là 0", () => {
    expect(phanTram(249, 250)).toBe(99);
    expect(phanTram(0, 0)).toBe(0);
  });
  it("câu chữ đủ ở cả hai ngôn ngữ", () => {
    const khoa = (o: object, p = ""): string[] => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? khoa(v, `${p}${k}.`) : [`${p}${k}`]));
    expect(khoa(vi.chuNhiem).sort()).toEqual(khoa(en.chuNhiem).sort());
    for (const m of ["chua_gan_lop", "khong_phai_chu_nhiem", "lop_chu_nhiem_sai"]) {
      expect((vi.hocKy.loi as Record<string, string>)[m]).toBeTruthy();
      expect((en.hocKy.loi as Record<string, string>)[m]).toBeTruthy();
    }
    expect(docFlash({ ok: "tvDaLuuLop" })).toMatchObject({ ok: "tvDaLuuLop" });
  });
});
