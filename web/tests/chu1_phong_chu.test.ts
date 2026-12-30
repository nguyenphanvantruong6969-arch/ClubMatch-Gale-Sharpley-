// CHU1 đợt 2 (Truong, 2026-12-28: "Làm đợt 2"): chữ phóng 130 % ở 360px không đẩy trang sang ngang.
// Bản đo thật bằng Chromium: scripts/kiem-phong-chu.mjs (CI). Test này giữ các luật CSS làm nên điều đó.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
const css = doc("src/app/globals.css").replace(/\/\*[\s\S]*?\*\//g, "");

describe("CHU1 đợt 2: phóng chữ", () => {
  it("cột của đầu trang và trang chữ co được theo màn hình", () => {
    for (const s of ["\\.page-head", "\\.prose"]) expect(css, s).toMatch(new RegExp(`\\n  ${s} \\{ display: grid; grid-template-columns: minmax\\(0, 1fr\\);`));
    expect(css).toMatch(/\.cd-chon \{ display: grid; grid-template-columns: 2rem minmax\(0, 14rem\);/);
  });

  it("tiến độ lớp: chỗ hẹp so với cỡ chữ thì câu trạng thái xuống hàng dưới", () => {
    expect(css).toMatch(/\.class-progress \{[^}]*container-type: inline-size/);
    expect(css).toMatch(/@container \(max-width: 30rem\) \{ \.class-progress li/);
  });

  it("CI đo ở 100, 130, 150 và 200 %", () => {
    expect(doc("../.github/workflows/web.yml")).toContain("node scripts/kiem-phong-chu.mjs");
    expect(doc("scripts/kiem-phong-chu.mjs")).toMatch(/PHONG = \[100, 130, 150, 200\]/);
    for (const phep of ["doTran", "doNgat", "doTrao"]) expect(doc("scripts/kiem-phong-chu.mjs")).toContain(`p.evaluate(${phep})`);
  });

  it("đợt 3: trần vw của tiêu đề và lề không chạm tới ở cỡ chữ mặc định, và giữ thứ bậc khi phóng 200 %", () => {
    const khoi = /@media \(max-width: 30rem\) \{\s*:root \{([^}]*)\}/.exec(css)![1];
    const tokens = doc("src/app/tokens.css").replace(/\/\*[\s\S]*?\*\//g, "");
    /** Cỡ (px) của `Nrem`, `Nvw`, tổng, `clamp()` và `min()`. */
    const tinh = (bt: string, rong: number, goc: number): number => {
      const js = bt.replace(/([\d.]+)rem/g, (_, n) => String(n * goc)).replace(/([\d.]+)vw/g, (_, n) => String((n * rong) / 100))
        .replace(/clamp\(([^,]+),([^,]+),([^)]+)\)/g, "Math.min($3, Math.max($1, $2))").replace(/(?<!Math\.)\bmin\(/g, "Math.min(");
      return Function(`return ${js}`)() as number;
    };
    const lay = (nguon: string, ten: string) => new RegExp(`--${ten}:\\s*([^;]+);`).exec(nguon)![1];
    const TEN = ["fs-display", "fs-hero", "fs-page", "fs-headline", "fs-section", "fs-title", "fs-figure"];
    for (const rong of [320, 360, 480]) for (const t of TEN) expect(tinh(lay(khoi, t), rong, 16), `${t} ${rong}`).toBeCloseTo(tinh(lay(tokens, t), rong, 16), 5);
    const bac = ["fs-page", "fs-section", "fs-title", "fs-figure"].map((t) => tinh(lay(khoi, t), 360, 32));
    for (let i = 1; i < bac.length; i++) expect(bac[i - 1]).toBeGreaterThan(bac[i]);
    expect(bac.at(-1)).toBeGreaterThan(32);
  });

  it("đợt 3: dấu phẩy không đứng đầu dòng; ô chọn dài thì có dấu ba chấm", () => {
    for (const p of ["src/app/[locale]/t/[org]/lop/page.tsx", "src/app/[locale]/t/[org]/thong-bao-clb/page.tsx", "src/app/[locale]/a/[org]/hoc-ky/[term]/thong-bao-clb/page.tsx", "src/app/[locale]/parent/page.tsx"])
      expect(doc(p), p).not.toMatch(/ghep\([^`\n]*`, /);
    expect(css).toMatch(/\.field select \{[^}]*text-overflow: ellipsis/);
  });

  it("dòng giữ chỗ của báo đã nộp đậm bằng dòng hiện, nếu không có giờ sẽ lệch một dòng", () => {
    const dam = (s: string) => new RegExp(`\\${s} \\{[^}]*font-weight:\\s*(\\d+)`).exec(css)?.[1];
    expect(dam(".reg-tt-giu")).toBe(dam(".notice-ok"));
    expect(dam(".notice-ok")).toBeDefined();
  });
});
