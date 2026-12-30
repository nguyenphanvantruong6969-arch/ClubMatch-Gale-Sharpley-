import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** NM11 (Truong, 2026-12-30): gạch chân không che dấu, không đứt giữa chừng. */
describe("NM11: gạch chân", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  it("nằm dưới dấu nặng và không né chân chữ", () => {
    expect(css).toMatch(/html \{ text-decoration-skip-ink: none; \}/);
    expect(css).not.toContain("text-underline-offset: 0.2em");
  });
  it("liên kết quay lại có mũi tên nên không gạch chân", () => {
    expect(css).toMatch(/a\.crumb \{ text-decoration-line: none; \}/);
  });
});
