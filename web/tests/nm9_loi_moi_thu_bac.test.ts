import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import vi from "../messages/vi.json";

/** NM9 (Truong, 2026-12-30: "typography visual hierarchy can be applied here"): lời mời danh sách chờ đọc theo thứ tự chỗ, hạn, việc. */
describe("NM9: thứ bậc của lời mời", () => {
  const tsx = readFileSync("src/components/ket_qua/DanhSachCho.tsx", "utf8");
  it("chỗ, hạn, rồi mỗi hệ quả đứng ngay trên việc của nó", () => {
    const thuTu = ['"cho.coCho"', '"cho.han"', "moi-han", '"cho.quaHan"', '"cho.roiChoCu"', '"cho.nhan"', '"cho.tuChoiHeQua"', '"cho.tuChoi"'].map((k) => tsx.indexOf(k));
    expect(thuTu.every((v, i) => v > (thuTu[i - 1] ?? -1))).toBe(true);
  });
  it("hạn là dòng lớn riêng, không nằm trong câu; việc từ chối không viết chữ mờ", () => {
    expect(vi.ketQua.cho.han).not.toContain("{het}");
    expect(tsx).not.toMatch(/className="muted">\{t\.giu\("cho\.tuChoiHeQua"\)/);
    expect(readFileSync("src/app/globals.css", "utf8")).toMatch(/\.loi-moi \.moi-han \{[^}]*font-size: var\(--fs-title\)/);
  });
});
