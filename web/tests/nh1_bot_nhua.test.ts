import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const doc = (f: string) => readFileSync(join(__dirname, "..", "src", f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** NH1 (Truong, 2026-12-29: trang học sinh «hơi nhựa»): không hộp lồng hộp, không nét đứt, không vạch đen. */
describe("NH1: bớt cảm giác nhựa", () => {
  const css = doc("app/globals.css");
  const than = (chon: string) => css.match(new RegExp(`(?:^|\\n)\\s*${chon} \\{([^}]*)\\}`))?.[1] ?? "";

  it("đồng hồ tới hạn không có khung ngoài quanh ba ô", () => {
    expect(than("\\.dem-nguoc")).toContain("display: flex");
    expect(than("\\.dem-nguoc")).not.toMatch(/border|background|box-shadow/);
    expect(than("\\.dem-o")).toContain("border: 1px solid");
  });

  it("trong phiếu, thẻ câu lạc bộ là một ô viền mảnh, «Chi tiết» nằm trong ô; đang chọn thì viền đất nung", () => {
    expect(than("\\.reg \\.tile-item")).toBeDefined();
    expect(css).toMatch(/\.reg \.tile-item \{[^}]*border: 1px solid var\(--border\)/);
    expect(css).toMatch(/\.reg \.tile-item:has\(> \.tile\[aria-pressed="true"\]\) \{[^}]*var\(--action\)[^}]*var\(--selected\)/);
    expect(than("\\.reg \\.tile")).toContain("border-color: transparent");
  });

  it("nút đang tắt không dùng nét đứt; vạch số chỗ không dùng màu mực", () => {
    expect(doc("app/ui.css")).not.toContain("dashed");
    expect(than("\\.seat-fill")).toContain("var(--border-control)");
    expect(css).not.toContain(".seat-over");
  });
});
