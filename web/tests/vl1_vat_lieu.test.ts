import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// VL1 (Truong, 2026-12-28: "Apply apple materials"): vật liệu mờ chỉ ở lớp điều khiển nổi; chữ vẫn đọc được khi thứ tệ nhất nằm bên dưới.
const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
const sach = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const tokens = sach(doc("src/app/tokens.css"));
const css = sach(doc("src/app/vat_lieu.css"));

const khoi = (mo: string) => {
  const d = tokens.indexOf(mo);
  const than = tokens.slice(d, tokens.indexOf("\n}", d));
  return Object.fromEntries([...than.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
};
const sang = khoi(":root {");
const dem = { ...sang, ...khoi(':root[data-theme="dark"] {') };

type Bo3 = [number, number, number];
/** Giá trị OKLab (đặc) của một token; hiểu var(), oklch() và color-mix(in oklab, a p%, b). */
function lab(bang: Record<string, string>, v: string): Bo3 {
  const r = /^var\((--[\w-]+)\)$/.exec(v);
  if (r) return lab(bang, bang[r[1]]);
  const o = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/.exec(v);
  if (o) { const h = (Number(o[3]) * Math.PI) / 180; return [Number(o[1]), Number(o[2]) * Math.cos(h), Number(o[2]) * Math.sin(h)]; }
  const m = /^color-mix\(in oklab, (var\([^)]+\)) (\d+)%, (var\([^)]+\))\)$/.exec(v)!;
  const [a, b, p] = [lab(bang, m[1]), lab(bang, m[3]), Number(m[2]) / 100];
  return a.map((x, i) => x * p + b[i] * (1 - p)) as Bo3;
}
const gam = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
const thang = (x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
/** sRGB có gamma, vì trình duyệt chồng lớp trong suốt ở không gian này. */
function rgb([L, a, b]: Bo3): Bo3 {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
    .map((x) => gam(Math.min(1, Math.max(0, x)))) as Bo3;
}
const choi = (c: Bo3) => 0.2126 * thang(c[0]) + 0.7152 * thang(c[1]) + 0.0722 * thang(c[2]);
const tuongPhan = (a: Bo3, b: Bo3) => { const [x, y] = [choi(a), choi(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** Vật liệu `ten` chồng lên màu `duoi`. */
function chong(bang: Record<string, string>, ten: string, duoi: string): Bo3 {
  const m = /^color-mix\(in oklab, (var\([^)]+\)) (\d+)%, transparent\)$/.exec(bang[ten])!;
  const [tren, d, p] = [rgb(lab(bang, m[1])), rgb(lab(bang, duoi)), Number(m[2]) / 100];
  return tren.map((x, i) => x * p + d[i] * (1 - p)) as Bo3;
}
const HAI = [["sáng", sang], ["đêm", dem]] as const;

describe("VL1: chữ trên vật liệu đọc được dù bên dưới là màu nào của trang", () => {
  const DUOI = ["--text", "--brand", "--ok", "--surface-raised", "--surface", "--action", "--logo-the", "--logo-vien"];
  for (const [ten, bang] of HAI) {
    it.each(DUOI)(`${ten}: trên %s`, (d) => {
      const c = (t: string) => rgb(lab(bang, `var(${t})`));
      for (const chu of ["--text", "--text-2"]) expect(tuongPhan(c(chu), chong(bang, "--vl-thuong", `var(${d})`)), `đầu trang ${chu}`).toBeGreaterThanOrEqual(4.5);
      for (const chu of ["--text", "--text-2", "--action"]) expect(tuongPhan(c(chu), chong(bang, "--vl-day", `var(${d})`)), `bảng nổi ${chu}`).toBeGreaterThanOrEqual(4.5);
    });
  }
});

describe("VL1: nút nhỏ trên thanh đầu trang", () => {
  it("nền nút pha 8 % màu chữ trên vật liệu, chữ vẫn ≥ 4.5:1", () => {
    for (const [ten, bang] of HAI) for (const d of ["--text", "--brand", "--logo-the"]) {
      const chu = rgb(lab(bang, "var(--text)")), nen = chong(bang, "--vl-thuong", `var(${d})`);
      expect(bang["--vl-o"]).toContain("var(--text) 8%");
      expect(tuongPhan(chu, nen.map((x, i) => x * 0.92 + chu[i] * 0.08) as Bo3), `${ten} ${d}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("VL1: vật liệu chỉ ở lớp điều khiển nổi", () => {
  it("chỉ thanh đầu trang, trình đơn, bảng cookie và thanh nút dính đáy được làm mờ", () => {
    const chon = [...css.matchAll(/([^{};]+)\{[^{}]*[^-]backdrop-filter: var\([^{}]*\}/g)].map((m) => m[1].trim());
    expect(chon).toEqual([".site-header", ".menu-pop, .cookie-bar, .action-bar, .demo-dock"]);
    for (const f of ["globals.css", "ui.css", "motion.css", "bam.css"]) expect(sach(doc(`src/app/${f}`)), f).not.toContain("backdrop-filter");
  });
  it("giảm trong suốt, tăng tương phản, màu ép buộc hoặc trình duyệt cũ: nền đặc", () => {
    const vao = css.indexOf("prefers-reduced-transparency: no-preference");
    expect(css.slice(0, css.indexOf("{", vao))).toMatch(/@supports \(\(backdrop-filter[\s\S]*prefers-contrast: no-preference\) and \(forced-colors: none\)/);
    expect(css.indexOf(".site-header { background: var(--vl-thuong)")).toBeGreaterThan(vao);
  });
});

describe("VL1: mặt phẳng của trang công khai", () => {
  it("cùng sắc ấm với nền trang (góc màu lệch dưới 15 độ)", () => {
    const goc = ([, a, b]: Bo3) => (Math.atan2(b, a) * 180) / Math.PI;
    for (const [ten, bang] of HAI) for (const t of ["--am-2", "--am-tonal", "--am-vien"]) expect(Math.abs(goc(lab(bang, `var(${t})`)) - goc(lab(bang, "var(--nen)"))), `${ten} ${t}`).toBeLessThan(15);
  });
  it("mỗi bậc nhìn ra được: tấm tách khỏi nền; ban đêm càng gần càng sáng (L14)", () => {
    const L = (b: Record<string, string>, t: string) => lab(b, `var(${t})`)[0];
    expect(L(sang, "--nen") - L(sang, "--am-2")).toBeGreaterThan(0.02);
    const bac = ["--nen", "--am-2", "--am-to", "--noi"].map((t) => L(dem, t));
    expect(bac).toEqual([...bac].sort((a, b) => a - b));
    expect(bac[1] - bac[0]).toBeGreaterThan(0.02);
  });
  it("chữ ≥ 4.5:1 trên mọi mặt phẳng, ở cả hai giao diện", () => {
    for (const [ten, bang] of HAI) {
      const c = (t: string) => rgb(lab(bang, `var(${t})`));
      for (const nen of ["--am-to", "--am-2", "--nen"]) for (const chu of ["--text", "--text-2", "--action", "--ok"]) expect(tuongPhan(c(chu), c(nen)), `${ten} ${chu} / ${nen}`).toBeGreaterThanOrEqual(4.5);
      expect(tuongPhan(c("--on-tonal"), c("--dai-nut")), ten).toBeGreaterThanOrEqual(4.5);   // VL4
      expect(tuongPhan(c("--on-tonal"), c("--am-tonal")), ten).toBeGreaterThanOrEqual(4.5);
    }
  });
});
