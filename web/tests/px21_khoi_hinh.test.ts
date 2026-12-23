import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// PX21 (Truong, 2026-12-23): thêm khối cơ bản và chuyển động ở trang chủ.
const doc = (p: string) => readFileSync(join(__dirname, "..", "src/components/trang", p), "utf8");
const css = doc("KhoiHinh.css").replace(/\/\*[\s\S]*?\*\//g, "");
const moc = css.indexOf("@media (prefers-reduced-motion: no-preference)");
const dai = doc("DaiHinh.tsx");

describe("PX21: khối hình và dải gạch", () => {
  it("giảm chuyển động: khối hình đứng yên, kể cả khi chạm", () => {
    expect(moc).toBeGreaterThan(0);
    expect(css.slice(0, moc)).not.toMatch(/animation|transition|rotate|translate|scale/);
  });
  it("không có chuyển động lặp mãi; nhịp đung đưa dưới 5 giây (WCAG 2.2.2)", () => {
    expect(css).not.toMatch(/infinite/);
    const [, ms, lan] = css.match(/kh-lac (\d+)ms [^;]*? (\d+) alternate/)!;
    expect(Number(ms) * Number(lan)).toBeLessThan(5000);
  });
  it("chỉ dùng màu trong bộ token, phẳng", () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|oklch|gradient|shadow/i);
  });
  it("dải gạch là trang trí: trình đọc màn hình bỏ qua; hai ô cạnh nhau khác hình và khác màu", () => {
    expect(dai).toContain('className="dai-hinh" aria-hidden="true"');
    const o = [...dai.slice(dai.indexOf("const DAI")).matchAll(/\["(\w+)", "([a-d])"\]/g)].map((m) => [m[1], m[2]]);
    expect(o).toHaveLength(12);
    for (let i = 1; i < o.length; i++) {
      expect(o[i][0]).not.toBe(o[i - 1][0]);
      expect(o[i][1]).not.toBe(o[i - 1][1]);
    }
  });
  it("trôi theo chuột chỉ gắn khi có chuột và không giảm chuyển động", () => {
    expect(doc("TheoChuot.tsx")).toContain("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  });
});
