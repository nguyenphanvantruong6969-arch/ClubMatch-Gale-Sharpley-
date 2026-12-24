import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { seChuyenTrang } from "../src/lib/giao_dien/dang_mo";

// PX28: mọi thứ bấm được phản ứng ngay khi chạm, chỉ bằng CSS (DESIGN.md mục 8, luật L1, L13, L16, L17).
// Phần đo thời gian thật nằm ở scripts/kiem-phan-ung.mjs (chạy trong CI bằng Chromium).
const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
const sach = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const bam = sach(doc("src/app/bam.css"));
const tokens = sach(doc("src/app/tokens.css"));

function khoi(mo: string): Record<string, string> {
  const i = tokens.indexOf(mo);
  let d = 0, j = tokens.indexOf("{", i);
  const dau = j;
  for (; j < tokens.length; j++) { if (tokens[j] === "{") d++; if (tokens[j] === "}" && --d === 0) break; }
  const than = tokens.slice(dau + 1, j).replace(/@media[^{]*\{[^}]*\}/g, "");
  return Object.fromEntries([...than.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}
type Mau = { rgb: number[]; a: number };
function doi(v: string): Mau {
  const m = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\s*\)$/.exec(v);
  if (!m) throw new Error(`không phải oklch: ${v}`);
  const [L, C, h] = [Number(m[1]), Number(m[2]), (Number(m[3]) * Math.PI) / 180];
  const [a, b] = [C * Math.cos(h), C * Math.sin(h)];
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const tuyen = [4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s];
  return { rgb: tuyen.map((x) => Math.min(1, Math.max(0, x))).map((x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)), a: Number(m[4] ?? 1) };
}
const luong = (c: number[]) => c.map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((t, x, i) => t + x * [0.2126, 0.7152, 0.0722][i], 0);
const phu = (nen: number[], lop: Mau) => nen.map((x, i) => x * (1 - lop.a) + lop.rgb[i] * lop.a);
const tuongPhan = (a: number[], b: number[]) => { const [x, y] = [luong(a), luong(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const doSang = (c: number[]) => 116 * Math.cbrt(luong(c)) - 16;

const sang = khoi(":root {");
const toi = { ...sang, ...khoi(':root[data-theme="dark"] {') };

describe("PX28: lớp phủ khi bấm", () => {
  it("phủ mọi loại thứ bấm được, nằm ngoài @layer và được nạp trước motion.css", () => {
    const dau = bam.slice(0, bam.indexOf("@layer"));
    for (const s of ["a[href]", "button", "summary", '[role="option"]', '[type="checkbox"]', '[type="radio"]']) expect(dau).toContain(s);
    const g = doc("src/app/globals.css");
    expect(g.indexOf('@import "./bam.css"')).toBeGreaterThan(0);
    expect(g.indexOf('@import "./bam.css"')).toBeLessThan(g.indexOf('@import "./motion.css"'));
  });

  it("vào ngay (0 ms) và là màu, nên người bật giảm chuyển động vẫn thấy", () => {
    const luat = /:active:where\([\s\S]*?\{([^}]*)\}/.exec(bam)?.[1] ?? "";
    expect(luat).toMatch(/--bam:\s*1/);
    expect(luat).toMatch(/transition-duration:\s*0s/);
    expect(bam).not.toMatch(/transform|prefers-reduced-motion/);
  });

  it("không kiểu nào khác đặt lại chuyển tiếp của nút mà quên lớp phủ", () => {
    for (const p of ["src/app/globals.css", "src/app/ui.css", "src/app/motion.css"]) {
      for (const m of sach(doc(p)).matchAll(/([^{}]*(?:\.btn|\.tile|\.icon-btn|\.link-btn|\.portal-tabs a)[^{}]*)\{([^{}]*)\}/g)) {
        const t = /transition:\s*([^;]+)/.exec(m[2]);
        // globals.css nằm trong @layer nên bam.css thắng; hai tệp kia thì phải kể cả `--bam`.
        if (t && p !== "src/app/globals.css") expect(t[1], m[1].trim()).toContain("--bam");
      }
    }
  });

  for (const [ten, b] of [["sáng", sang], ["đêm", toi]] as const) {
    const mau = (k: string): Mau => { const v = b[k]; const m = /^var\((--[\w-]+)\)$/.exec(v); return m ? mau(m[1]) : doi(v); };
    it(`${ten}: thấy rõ và chữ vẫn đọc được trên lớp phủ`, () => {
      for (const n of ["--surface", "--surface-raised", "--surface-1", "--surface-2", "--surface-3", "--surface-4", "--selected"]) {
        const nen = mau(n).rgb, moi = phu(nen, mau("--press"));
        expect(Math.abs(doSang(moi) - doSang(nen)), `độ đổi ${n}`).toBeGreaterThanOrEqual(5);
        for (const c of ["--text", "--text-2"]) expect(tuongPhan(mau(c).rgb, moi), `${c} / ${n}`).toBeGreaterThanOrEqual(4.5);
      }
      expect(tuongPhan(mau("--on-tonal").rgb, phu(mau("--tonal").rgb, mau("--press")))).toBeGreaterThanOrEqual(4.5);
      for (const n of ["--action", "--action-hover"]) {
        const nen = mau(n).rgb, moi = phu(nen, mau("--press-dam"));
        expect(Math.abs(doSang(moi) - doSang(nen)), `độ đổi ${n}`).toBeGreaterThanOrEqual(5);
        expect(tuongPhan(mau("--on-action").rgb, moi)).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});

describe("PX28: liên kết đang mở giữ dấu tới trang sau", () => {
  const o = "https://clubmatch.test/s/a";
  const b = { nut: 0, phimPhu: false, dich: "https://clubmatch.test/s/b", target: "", taiVe: false };
  it("đánh dấu khi thật sự chuyển trang, kể cả chỉ đổi tham số", () => {
    expect(seChuyenTrang(b, o)).toBe(true);
    expect(seChuyenTrang({ ...b, dich: `${o}?ky=2` }, o)).toBe(true);
  });
  it.each([
    ["mở thẻ mới", { target: "_blank" }], ["chuột giữa", { nut: 1 }], ["giữ phím phụ", { phimPhu: true }], ["tải tệp", { taiVe: true }],
    ["tệp từ máy chủ", { dich: "https://clubmatch.test/api/xuat" }], ["mỏ neo", { dich: `${o}#main` }], ["trang khác", { dich: "https://example.com/" }], ["mailto", { dich: "mailto:a@b.c" }],
  ])("không đánh dấu: %s", (_, doi) => expect(seChuyenTrang({ ...b, ...doi }, o)).toBe(false));
});
