import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { nhacLaiSau } from "@/lib/hoc_ky/nhac_lai";

/** NM15 (Truong, 2026-12-30): bớt dòng và khoảng trống ở trang Tiến độ, đã nhắc thì khóa nút, gấp thanh bên thì nội dung nở ra. */
describe("NM15", () => {
  const nay = Date.parse("2026-12-30T10:00:00Z");
  it("trong 24 giờ sau lần nhắc thì khóa, qua 24 giờ thì mở", () => {
    expect(nhacLaiSau(null, nay)).toBeNull();
    expect(nhacLaiSau("2026-12-30T09:00:00Z", nay)?.toISOString()).toBe("2026-12-31T09:00:00.000Z");
    expect(nhacLaiSau("2026-12-29T09:00:00Z", nay)).toBeNull();
  });
  it("trang Tiến độ bỏ hai dòng đã gạch và câu ghi chú", () => {
    const s = readFileSync("src/app/[locale]/a/[org]/hoc-ky/[term]/tien-do/page.tsx", "utf8");
    expect(s).not.toContain("{h.data.name}");
    expect(s).not.toContain("tienDo.nhacGhiChu");
    expect(s).not.toContain("tong.nhap");
    expect(s).toContain("disabled={!!lai}");
  });
  it("gấp thanh bên có chuyển động và nội dung rộng ra thật", () => {
    expect(readFileSync("src/app/motion.css", "utf8")).toMatch(/\.khung-cong \{ transition: grid-template-columns/);
    expect(readFileSync("src/app/globals.css", "utf8")).toMatch(/\.ben-gap \.khung-noi \.page\.portal:not\(:has\(\.hai-cot\)\) \{ max-inline-size: 76rem/);
  });
});
