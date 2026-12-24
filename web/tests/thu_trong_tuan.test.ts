import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import vi from "../messages/vi.json";
import en from "../messages/en.json";

describe("tên thứ và trang học kỳ (UI4)", () => {
  it("đủ 7 thứ theo ISO (1 = Thứ Hai, 7 = Chủ nhật), cả hai ngôn ngữ", () => {
    expect(Object.keys(vi.hocKy.chung.thu)).toEqual(["t1", "t2", "t3", "t4", "t5", "t6", "t7"]);
    expect(vi.hocKy.chung.thu.t1).toBe("Thứ Hai");
    expect(vi.hocKy.chung.thu.t7).toBe("Chủ nhật");
    expect(en.hocKy.chung.thu.t1).toBe("Monday");
    expect(en.hocKy.chung.thu.t7).toBe("Sunday");
  });
  it("trang học kỳ không có dòng «Trên trang này» lặp lại các mục bên dưới (Truong, 2026-12-24)", () => {
    const trang = readFileSync(join(__dirname, "../src/app/[locale]/a/[org]/hoc-ky/[term]/page.tsx"), "utf8");
    expect(trang).not.toContain("jump-nav");
    for (const id of ["gd", "buoi", "nhom", "clb"]) expect(trang).toContain(`id="${id}"`);
  });
});
