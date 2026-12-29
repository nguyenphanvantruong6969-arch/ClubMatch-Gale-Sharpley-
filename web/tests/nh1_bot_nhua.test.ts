import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const doc = (f: string) => readFileSync(join(__dirname, "..", "src", f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** NH1 (Truong, 2026-12-29: trang học sinh «hơi nhựa»): không hộp lồng hộp, không nét đứt, không vạch đen. */
describe("NH1: bớt cảm giác nhựa", () => {
  const css = doc("app/globals.css");
  const than = (chon: string) => css.match(new RegExp(`(?:^|\\n)\\s*${chon} \\{([^}]*)\\}`))?.[1] ?? "";

  // NH3 (Truong, 2026-12-29): phiếu đăng ký theo bản mẫu đã duyệt, thay ô đếm ngược và ô câu lạc bộ của NH1.
  it("hạn chót là chữ, không đóng khung", () => {
    expect(than("\\.dem-nguoc")).toContain("display: flex");
    expect(than("\\.dem-nguoc")).not.toMatch(/border|background|box-shadow/);
    expect(css).not.toContain(".dem-o");
  });

  it("trong phiếu, câu lạc bộ là hàng ngăn bằng đường mảnh; đang chọn thì vòng chọn đất nung có dấu", () => {
    expect(than("\\.reg \\.tile-item")).toContain("border-block-end: 1px solid var(--border)");
    expect(than("\\.reg \\.tile-item")).not.toMatch(/border-radius|background/);
    expect(than("\\.reg \\.tile")).toContain("border: 0");
    expect(css).toMatch(/\.reg \.tile\[aria-pressed="true"\] \.tile-state \{[^}]*var\(--action\)/);
    expect(css).toMatch(/\.reg \.tile\[aria-pressed="true"\] \.tile-state::after \{[^}]*rotate/);
  });

  it("nút đang tắt không dùng nét đứt; vạch số chỗ không dùng màu mực", () => {
    expect(doc("app/ui.css")).not.toContain("dashed");
    expect(than("\\.seat-fill")).toContain("var(--border-control)");
    expect(css).not.toContain(".seat-over");
  });
});
