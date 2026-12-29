import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { datGocMo } from "../src/lib/giao_dien/mo_tu_nut";

// MN1: hộp chi tiết câu lạc bộ mở ra từ nút vừa bấm (DESIGN.md luật L16, L17).
const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");

describe("datGocMo", () => {
  const goc = (hop: [number, number], nut: [number, number, number, number]) => {
    const dat: Record<string, string> = {};
    datGocMo(
      { offsetLeft: hop[0], offsetTop: hop[1], style: { setProperty: (k: string, v: string) => { dat[k] = v; } } } as never,
      { getBoundingClientRect: () => ({ left: nut[0], top: nut[1], width: nut[2], height: nut[3] }) } as never,
    );
    return dat["--goc"];
  };
  it("gốc là tâm của nút, tính theo góc trên bên trái của hộp", () => {
    expect(goc([100, 50], [300, 200, 80, 48])).toBe("240px 174px");
  });
  it("nút nằm ngoài hộp thì gốc cũng nằm ngoài, hộp vẫn đi ra từ phía nút", () => {
    expect(goc([400, 300], [20, 10, 60, 40])).toBe("-350px -270px");
  });
});

describe("chuyển động của .sheet", () => {
  const css = doc("src/app/motion.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const bd = css.indexOf("@media (prefers-reduced-motion: no-preference)");
  it("mọi luật .sheet nằm trong khối cho phép chuyển động", () => {
    expect(css.indexOf(".sheet")).toBeGreaterThan(bd);
  });
  it("lớn lên từ --goc, bắt đầu từ 0.95 trở lên, đóng ngắn hơn mở", () => {
    expect(css).toMatch(/\.sheet \{[^}]*transform-origin: var\(--goc, 50% 50%\)/);
    const co = [...css.matchAll(/\.sheet[^{}]*\{[^}]*\bscale: ([\d.]+)/g)].map((m) => Number(m[1]));
    expect(co.length).toBeGreaterThanOrEqual(2);
    for (const c of co) expect(c).toBeGreaterThanOrEqual(0.95);
    expect(css).toMatch(/\.sheet, \.sheet::backdrop \{ transition-duration: var\(--t-fast\)/);
    expect(css).toMatch(/\.sheet\[open\], \.sheet\[open\]::backdrop \{ transition-duration: var\(--t-slow\)/);
  });
  it("hộp đang đóng không chặn cú bấm kế tiếp", () => {
    expect(css).toMatch(/\.sheet:not\(\[open\]\) \{[^}]*pointer-events: none/);
  });
  it("hộp chi tiết đặt gốc ngay sau khi mở", () => {
    expect(doc("src/components/dang_ky/ChiTietClb.tsx")).toMatch(/d\.showModal\(\);\s*if \(nut\.current\) datGocMo\(d, nut\.current\);/);
  });
});
