import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { CO_TINH_HINH, ngayHien, phanTram } from "@/lib/phan_bo/tinh_hinh";

const khoa = (o: object, goc = ""): string[] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === "string" ? [goc + k] : khoa(v as object, `${goc}${k}.`)));

describe("QL1 tình hình CLB", () => {
  it("không có số liệu thì không phải 0 %", () => {
    expect(phanTram(null)).toBeNull();
    expect(phanTram(0)).toBe(0);
    expect(phanTram(0.756)).toBe(76);
  });

  it("ngày không lệch múi giờ", () => {
    expect(ngayHien("2026-12-01", "en")).toBe("01/12/2026");
  });

  it("vi và en cùng khoá, mỗi cờ có nhãn", () => {
    expect(khoa(vi.hocKy.tinhHinh).sort()).toEqual(khoa(en.hocKy.tinhHinh).sort());
    for (const c of CO_TINH_HINH) expect(vi.hocKy.tinhHinh.co[c]).toBeTruthy();
  });

  it("lời tiếng Việt không xưng «em»", () => {
    expect(Object.values(vi.hocKy.tinhHinh).map((v) => JSON.stringify(v)).join(" ")).not.toMatch(/(^|[\s"])em([\s".,]|$)/i);
  });
});
