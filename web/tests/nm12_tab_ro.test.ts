import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** NM12 (Truong, 2026-12-30): mục chưa chọn cũng trông như một tab. */
describe("NM12: tab nhìn ra là tab", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  it("các tab nằm trên một rãnh nền phủ, mục đang xem là viên thuốc trắng", () => {
    expect(css).toMatch(/\.portal-tabs \{[^}]*background: var\(--tint\); border-block-end: 0;/);
  });
  it("gạch chấm của chữ viết tắt cũng nằm dưới dấu", () => {
    expect(css).toMatch(/abbr\[title\] \{ text-decoration-skip-ink: none; text-underline-offset: 0\.35em; \}/);
  });
});
