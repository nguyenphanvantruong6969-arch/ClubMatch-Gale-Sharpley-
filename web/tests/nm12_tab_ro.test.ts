import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** NM12 (Truong, 2026-12-30): mục chưa chọn cũng trông như một tab. */
describe("NM12: tab nhìn ra là tab", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  const chuyen = readFileSync("src/app/motion.css", "utf8");
  it("mục chưa chọn có nền phủ, kể cả thanh chính của cổng", () => {
    expect(chuyen).toMatch(/\.portal-tabs a:not\(\[aria-current="page"\]\) \{ background-color: var\(--tint\)/);
  });
  it("gạch chấm của chữ viết tắt cũng nằm dưới dấu", () => {
    expect(css).toMatch(/abbr\[title\] \{ text-decoration-skip-ink: none; text-underline-offset: 0\.35em; \}/);
  });
});
