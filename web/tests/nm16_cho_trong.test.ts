import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** NM16 (Truong, 2026-12-30): trang quản trị không chừa một mảng trống lớn ở dưới. */
describe("NM16", () => {
  it("tấm nội dung cao tới đáy màn hình, và trang Tiến độ có thanh tổng", () => {
    expect(readFileSync("src/app/globals.css", "utf8")).toMatch(/\.khung-noi > \.page\.portal \{ flex: 1 0 auto;/);
    expect(readFileSync("src/app/[locale]/a/[org]/hoc-ky/[term]/tien-do/page.tsx", "utf8")).toContain('className="seat-bar nop-tong"');
  });
});

describe("NM16: đã đăng nhập thì chân trang gọn", () => {
  it("chỉ còn cột pháp lý, không dải đồi", () => {
    const s = readFileSync("src/components/SiteFooter.tsx", "utf8");
    expect(s).toContain('!gon || cot === "phapLy"');
    expect(s).toContain("{!gon && <CanhDoi />}");
    expect(readFileSync("src/app/[locale]/layout.tsx", "utf8")).toContain("<SiteFooter gon={daVao} />");
  });
});

describe("NM16: bảng lớp hiện đủ", () => {
  it("không giấu hàng sau vùng cuộn không có dấu hiệu", () => {
    expect(readFileSync("src/app/[locale]/a/[org]/hoc-ky/[term]/tien-do/page.tsx", "utf8")).toContain("table-wrap bang-du");
  });
});
