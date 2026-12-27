import { describe, expect, it } from "vitest";
import { thuCua, xepTheoThu } from "../src/lib/hoc_ky/thu_tu_buoi";

const ten = (ds: { label: string; weekday?: number | null }[]) => xepTheoThu(ds).map((b) => b.label);

describe("buổi xếp theo thứ trong tuần", () => {
  it("theo cột thứ, không theo vần", () => {
    expect(ten([{ label: "Thứ Sáu", weekday: 5 }, { label: "Thứ Ba", weekday: 2 }, { label: "Thứ Hai", weekday: 1 }])).toEqual(["Thứ Hai", "Thứ Ba", "Thứ Sáu"]);
  });
  it("chưa nhập cột thứ thì đoán từ tên; tên lạ đứng cuối", () => {
    expect(ten([{ label: "Buổi ngoại khoá" }, { label: "Chủ nhật" }, { label: "Thứ Năm" }, { label: "Thứ 2" }, { label: "Thứ Tư" }, { label: "Thứ Bảy" }]))
      .toEqual(["Thứ 2", "Thứ Tư", "Thứ Năm", "Thứ Bảy", "Chủ nhật", "Buổi ngoại khoá"]);
    expect(thuCua({ label: "Thu 3" })).toBe(8);
    expect(thuCua({ label: "Friday" })).toBe(5);
  });
});
