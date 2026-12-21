import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "../src/app/globals.css"), "utf8");
const tokens = readFileSync(join(__dirname, "../src/app/tokens.css"), "utf8");

describe("SP1: khoảng cách không đổi khi chuyển chế độ, tab, trang", () => {
  it("chừa sẵn chỗ thanh cuộn để trang không nhảy ngang", () => {
    expect(css).toMatch(/html\s*\{[^}]*scrollbar-gutter:\s*stable/);
  });
  it("chân trang luôn nằm đáy khung nhìn (body cột, main co giãn)", () => {
    expect(css).toMatch(/min-block-size:\s*100dvh/);
    expect(css).toMatch(/body > main\s*\{\s*flex:\s*1 0 auto/);
  });
  it("bộ token đêm chỉ đổi màu, không đổi khoảng cách/cỡ chữ/viền", () => {
    const khoi = tokens.slice(tokens.indexOf(':root[data-theme="dark"]'));
    expect(khoi).not.toMatch(/--(s|fs|lh|r|tap)-[\w-]+\s*:/);
  });
});

describe("SP1: DESIGN.md ghi luật ổn định bố cục", () => {
  it("có mục Stability Rules với đủ 10 luật", () => {
    const md = readFileSync(join(__dirname, "../../DESIGN.md"), "utf8");
    const mucLuat = md.slice(md.indexOf("## 7. Stability Rules"));
    expect(mucLuat.length).toBeGreaterThan(100);
    for (let i = 1; i <= 10; i++) expect(mucLuat).toContain(`\n${i}. **`);
  });
});
