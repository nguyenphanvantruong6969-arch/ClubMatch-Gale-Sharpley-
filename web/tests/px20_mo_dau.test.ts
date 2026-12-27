import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// PX20 (Truong, 2026-12-23): logo mở ra khi vào trang, các mục trượt lên nhẹ khi cuộn. BT10 (Truong, 2026-12-27): bỏ làm mờ.
const css = readFileSync(join(__dirname, "..", "src/components/trang/MoDau.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const theoChuot = readFileSync(join(__dirname, "..", "src/components/trang/TheoChuot.tsx"), "utf8");
const moc = css.indexOf("@media (prefers-reduced-motion: no-preference)");
const cuon = css.indexOf("@supports ((animation-timeline: view()) and (animation-range: entry))");

describe("PX20: chuyển động phần mở đầu và khi cuộn", () => {
  it("giảm chuyển động thì không có hiệu ứng nào", () => {
    expect(moc).toBeGreaterThan(0);
    expect(css.slice(0, moc)).not.toMatch(/animation|transition|opacity/);
  });
  it("hiệu ứng theo cuộn chỉ bật khi trình duyệt hỗ trợ, nên không nơi nào bị kẹt mờ", () => {
    expect(cuon).toBeGreaterThan(moc);
    expect(css.indexOf("animation-timeline:")).toBeGreaterThan(moc);
    expect(css.slice(moc, cuon)).not.toMatch(/animation-timeline/);
  });
  it("tiêu đề, lời dẫn và nút không chờ hiệu ứng", () => {
    expect(css).not.toMatch(/\.hero|h1|\.lede|\.btn/);
  });
  it("logo mở xong trong 2 giây và chỉ chạy một lần", () => {
    expect(css).not.toMatch(/infinite/);
    for (const m of css.matchAll(/(\d+)ms var\(--ease-out\) calc\((\d+)ms \+ var\(--i\) \* (\d+)ms\)/g))
      expect(Number(m[1]) + Number(m[2]) + 9 * Number(m[3])).toBeLessThan(2000);
  });
  it("mục trượt khi cuộn chỉ dùng translate: chữ không bao giờ mờ (BT10), không đè lên scale của phản hồi khi chạm", () => {
    expect(css.match(/@keyframes md-len \{ from \{([^}]*)\}/)![1]).not.toMatch(/scale|opacity/);
  });
});

describe("BT10: logo mở ra đúng một lần", () => {
  it("xong thì đánh dấu và tắt hiệu ứng mở, để đổi ngôn ngữ không bắt nó chạy lại", () => {
    expect(theoChuot).toContain('el.dataset.daMo = ""');
    expect(css).toContain(".logo-lon[data-da-mo] :is(.ll-nen, .ll-phieu, .ll-tia line, .ll-tia circle, .ll-clb) { animation: none; }");
  });
});
