// @vitest-environment jsdom
/** NM2, NM3 (Truong, 2026-12-30): trang Gợi ý chỉ tiêu thoáng hơn, trang quản trị xem bằng hình và xếp được theo tỉ lệ. */
import { readFileSync } from "node:fs";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import BangLop from "@/components/truong/BangLop";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const doc = (t: string) => readFileSync(t, "utf8");

describe("NM3 bảng tỉ lệ nộp theo lớp", () => {
  const ds = [0, 10, 10, 40, 100].map((pt, i) => ({ khoa: `L${i}`, pt, chu: `${pt}%`, ten: `L${i}`, nop: `${pt} / 100` }));
  it("bấm cột Tỉ lệ thì đảo thứ tự của mọi lớp, kể cả lớp đang gấp; bấm lần nữa thì trở lại", async () => {
    const khung = document.createElement("div");
    const goc = createRoot(khung);
    await act(async () => goc.render(createElement(BangLop, { ds, hien: 2, chuThich: "Theo lớp", cot: { lop: "Lớp", nop: "Đã nộp", pt: "Tỉ lệ" }, them: "Thêm 3 lớp" })));
    const lop = () => [...khung.querySelectorAll("tbody th")].map((x) => x.textContent);
    const chieu = () => khung.querySelector("th:has(button)")!.getAttribute("aria-sort");
    const bam = () => act(async () => khung.querySelector("button")!.click());
    expect([lop(), chieu()]).toEqual([["L0", "L1", "L2", "L3", "L4"], "ascending"]);
    await bam();
    expect([lop(), chieu()]).toEqual([["L4", "L3", "L1", "L2", "L0"], "descending"]);
    expect(khung.querySelectorAll("details tbody th")).toHaveLength(3);
    await bam();
    expect([lop()[0], chieu()]).toEqual(["L0", "ascending"]);
    await act(async () => goc.unmount());
  });
});

describe("NM3 trang quản trị", () => {
  const trang = doc("src/app/[locale]/a/[org]/page.tsx");
  it("tiêu đề năm bước chỉ dành cho trình đọc màn hình; các học kỳ không lặp cùng một hình", () => {
    expect(trang).toContain('<h2 id="thuat-si" className="visually-hidden">');
    expect(trang).not.toContain('hinh="hocKy"');
  });
});

describe("NM2 gợi ý chỉ tiêu", () => {
  it("không gấp trong gấp (L25): mỗi bước chỉ một lần mở", () => {
    const m = doc("src/components/phan_bo/GoiYChiTieu.tsx");
    let sau = 0;
    for (const x of m.matchAll(/<(\/?)details\b/g)) { sau += x[1] ? -1 : 1; expect(sau).toBeLessThanOrEqual(1); }
    expect(sau).toBe(0);
  });
});
