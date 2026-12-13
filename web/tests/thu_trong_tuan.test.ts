import { describe, expect, it } from "vitest";
import vi from "../messages/vi.json";
import en from "../messages/en.json";

describe("tên thứ và menu nhảy trang học kỳ (UI4)", () => {
  it("đủ 7 thứ theo ISO (1 = Thứ Hai, 7 = Chủ nhật), cả hai ngôn ngữ", () => {
    expect(Object.keys(vi.hocKy.chung.thu)).toEqual(["t1", "t2", "t3", "t4", "t5", "t6", "t7"]);
    expect(vi.hocKy.chung.thu.t1).toBe("Thứ Hai");
    expect(vi.hocKy.chung.thu.t7).toBe("Chủ nhật");
    expect(en.hocKy.chung.thu.t1).toBe("Monday");
    expect(en.hocKy.chung.thu.t7).toBe("Sunday");
  });
  it("menu nhảy có đủ năm mục trỏ tới các phần của trang", () => {
    expect(Object.keys(vi.hocKy.chiTiet.nhay)).toEqual(["label", "gd", "buoi", "clb", "nhom", "xuat"]);
  });
});
