import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CHE_DO, cheDoTiep, cheDoTuCookie, docCheDo, DONG_CHE_DO, ghiCheDo, MAC_DINH, MAU_THANH, THOI_GIAN_CHUYEN } from "../src/lib/giao_dien/che_do";

const doc = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
const tokens = doc("../src/app/tokens.css");
const designMd = doc("../../DESIGN.md");

/** Lấy các khai báo `--ten: giá trị;` trong khối bắt đầu bằng `mo` (khớp ngoặc nhọn). */
function khoi(css: string, mo: string): Record<string, string> {
  const i = css.indexOf(mo);
  if (i < 0) throw new Error(`không thấy khối ${mo}`);
  let d = 0, j = css.indexOf("{", i);
  const dau = j;
  for (; j < css.length; j++) { if (css[j] === "{") d++; if (css[j] === "}" && --d === 0) break; }
  const than = css.slice(dau + 1, j).replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media[^{]*\{[^}]*\}/g, "");
  const ra: Record<string, string> = {};
  for (const m of than.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) ra[m[1]] = m[2].trim();
  return ra;
}

const sang = khoi(tokens, ":root {");
const toi = khoi(tokens, ':root[data-theme="dark"] {');

function giai(bang: Record<string, string>, ten: string, sau = 0): string {
  const v = bang[ten];
  if (v === undefined) throw new Error(`thiếu ${ten}`);
  const m = /^var\((--[\w-]+)\)$/.exec(v);
  if (m && sau < 8) return giai(bang, m[1], sau + 1);
  return v;
}

function oklchSangRgb(v: string): [number, number, number] {
  const m = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/.exec(v);
  if (!m) throw new Error(`không phải oklch đặc: ${v}`);
  const [L, C, h] = [Number(m[1]), Number(m[2]), (Number(m[3]) * Math.PI) / 180];
  const a = C * Math.cos(h), b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s,
  ].map((x) => Math.min(1, Math.max(0, x))) as [number, number, number];
}
const luong = (v: string) => { const [r, g, b] = oklchSangRgb(v); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export function tuongPhan(a: string, b: string) {
  const [x, y] = [luong(a), luong(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// [chữ, nền, mức tối thiểu]: chữ thường 4.5, thành phần giao diện (vòng focus) 3.
const CAP: Array<[string, string, number]> = [];
for (const nen of ["--surface", "--surface-raised", "--surface-2"]) {
  for (const chu of ["--text", "--text-2", "--text-3", "--action"]) CAP.push([chu, nen, 4.5]);
  CAP.push(["--focus", nen, 3]);
}
CAP.push(["--on-action", "--action", 4.5], ["--on-action", "--action-hover", 4.5]);
CAP.push(["--text", "--selected", 4.5], ["--action", "--selected", 4.5]);
CAP.push(["--ok", "--ok-wash", 4.5], ["--ok", "--surface", 4.5]);
CAP.push(["--draw", "--draw-wash", 4.5], ["--draw", "--surface", 4.5]);
CAP.push(["--danger", "--danger-wash", 4.5], ["--danger", "--surface", 4.5]);
for (const nen of ["--surface-2", "--surface-raised"]) CAP.push(["--ok", nen, 4.5], ["--draw", nen, 4.5], ["--danger", nen, 4.5]);
for (const nen of ["--selected", "--ok-wash", "--draw-wash", "--danger-wash"]) CAP.push(["--text-2", nen, 4.5]);
CAP.push(["--text", "--ok-wash", 4.5], ["--text", "--draw-wash", 4.5], ["--text", "--danger-wash", 4.5]);

describe("PX2 bảng màu sáng giữ đúng DESIGN.md", () => {
  const yaml: Record<string, string> = {};
  for (const m of designMd.matchAll(/^\s{2}([\w-]+):\s*"(oklch\([^)]*\))"/gm)) yaml[m[1]] = m[2];
  const anh: Record<string, string> = {
    "warm-paper": "--c-paper", "paper-shade": "--c-paper-shade", "paper-raised": "--c-paper-raised", hairline: "--c-hairline",
    "lamp-ink": "--c-ink", "ink-soft": "--c-ink-soft", "ink-quiet": "--c-ink-quiet", "kiln-clay": "--c-clay",
    "kiln-clay-deep": "--c-clay-deep", "clay-wash": "--c-clay-wash", "ledger-moss": "--c-moss", "moss-wash": "--c-moss-wash",
    "lottery-gold": "--c-gold", "gold-wash": "--c-gold-wash", "brick-rust": "--c-rust", "rust-wash": "--c-rust-wash", "focus-indigo": "--c-indigo",
  };
  it.each(Object.entries(anh))("%s", (ten, bien) => {
    expect(yaml[ten]).toBeTruthy();
    expect(sang[bien]).toBe(yaml[ten]);
  });
});

describe("PX2 độ tương phản (WCAG): chữ ≥ 4.5:1, vòng focus ≥ 3:1", () => {
  for (const [ten, bang] of [["sáng", sang], ["đêm", { ...sang, ...toi }]] as const) {
    it.each(CAP)(`${ten}: %s trên %s ≥ %s`, (chu, nen, min) => {
      // ink-quiet trên paper-shade = 4.36:1 (màu DESIGN.md giữ nguyên) nên cặp này bị CẤM dùng, không phải được miễn:
      // xem test "mọi mặt phẳng --surface-2 đổi --text-3 sang --text-2" bên dưới.
      if (chu === "--text-3" && nen === "--surface-2") return;
      const r = tuongPhan(giai(bang, chu), giai(bang, nen));
      expect(r, `${chu} / ${nen} = ${r.toFixed(2)}`).toBeGreaterThanOrEqual(min);
    });
  }
});

describe("PX2 băng giới thiệu giữ mực tối trên sét ở cả hai giao diện", () => {
  const band = khoi(tokens, ".band {");
  it("--text trên --brand của băng ≥ 4.5", () => {
    expect(band["--brand"]).toBe(sang["--c-clay"]);
    expect(tuongPhan(band["--text"], band["--brand"])).toBeGreaterThanOrEqual(4.5);
  });
  it("nút chính trong băng đọc được và mọi token chức năng được khai báo lại", () => {
    expect(tuongPhan(band["--on-action"], band["--action"])).toBeGreaterThanOrEqual(4.5);
    for (const k of ["--text-3", "--selected", "--border", "--surface-2", "--ok", "--draw", "--danger"]) expect(band[k], k).toBeTruthy();
  });
  it("giá trị khớp bộ sáng", () => {
    expect(band["--text"]).toBe(sang["--c-ink"]);
    expect(band["--action"]).toBe(sang["--c-clay-deep"]);
    expect(band["--surface-raised"]).toBe(sang["--c-paper-raised"]);
  });
});

describe("PX2 ink-quiet không bao giờ nằm trên paper-shade", () => {
  const css = ["globals", "motion", "ui"].map((f) => doc(`../src/app/${f}.css`).replace(/\/\*[\s\S]*?\*\//g, "")).join("\n");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].split(",").map((x) => x.trim()).filter(Boolean), body: m[2] }));
  it("pairing --text-3 / --surface-2 ở bộ sáng thật sự dưới 4.5 (nên cần luật này)", () => {
    expect(tuongPhan(giai(sang, "--text-3"), giai(sang, "--surface-2"))).toBeLessThan(4.5);
  });
  it("mọi mặt phẳng --surface-2 đổi --text-3 sang --text-2", () => {
    const phang = rules.filter((r) => /background(-color)?\s*:\s*var\(--surface-2\)/.test(r.body)).flatMap((r) => r.sel).filter((x) => !/:hover|:focus|::|@/.test(x));
    const daDoi = new Set(rules.filter((r) => /--text-3\s*:\s*var\(--text-2\)/.test(r.body)).flatMap((r) => r.sel));
    expect(phang.length).toBeGreaterThan(5);
    expect(phang.filter((x) => !daDoi.has(x))).toEqual([]);
  });
  it("--text-2 trên --surface-2 đạt 4.5 ở cả hai giao diện", () => {
    for (const bang of [sang, { ...sang, ...toi }]) expect(tuongPhan(giai(bang, "--text-2"), giai(bang, "--surface-2"))).toBeGreaterThanOrEqual(4.5);
  });
});

describe("PX2 bộ token đêm", () => {
  it("chỉ còn MỘT khối đêm (đặt bằng data-theme), không còn theo hệ thống", () => {
    expect(tokens).not.toContain("prefers-color-scheme");
    expect(tokens).not.toContain(':root:not([data-theme="light"])');
    expect(tokens.match(/^\s*color-scheme:\s*dark;/gm)?.length).toBe(1);
  });
  it("đổi cả bóng, lớp phủ và color-scheme", () => {
    for (const k of ["--shadow-lift", "--scrim", "--c-paper", "--c-ink", "--c-clay-deep"]) expect(toi[k], k).toBeTruthy();
  });
  it("globals / motion / ui không còn màu thô ngoài token", () => {
    for (const f of ["../src/app/globals.css", "../src/app/motion.css", "../src/app/ui.css"]) {
      const c = doc(f).replace(/\/\*[\s\S]*?\*\//g, "");
      const dong = c.split("\n").filter((l) => /oklch\(/.test(l));
      expect(dong, f).toEqual([]);
    }
  });
});

describe("PX2-FIX2 hai giao diện: sáng (mặc định) và đêm, chuyển mượt", () => {
  it("chỉ có light / dark; thiếu, rỗng hoặc lạ (kể cả cookie cũ) đều là SÁNG", () => {
    expect(CHE_DO).toEqual(["light", "dark"]);
    expect(MAC_DINH).toBe("light");
    expect(docCheDo("cm_theme=dark; a=b")).toBe("dark");
    expect(docCheDo("a=b; cm_theme=light")).toBe("light");
    for (const v of ["cm_theme=neon", "cm_theme=system", "cm_theme=", "", "x_cm_theme=dark"]) expect(docCheDo(v), v).toBe("light");
    expect(docCheDo(undefined)).toBe("light");
    expect(docCheDo(null)).toBe("light");
  });
  it("nút chỉ đổi qua lại hai chế độ", () => {
    expect(cheDoTiep("light")).toBe("dark");
    expect(cheDoTiep("dark")).toBe("light");
    expect(ghiCheDo("light")).toContain("cm_theme=light");
    expect(ghiCheDo("dark")).toContain("Max-Age=31536000");
  });
  it("máy chủ đọc cookie và LUÔN đặt data-theme ở <html>, không còn script nội tuyến (CSP có nonce)", () => {
    expect(cheDoTuCookie("dark")).toBe("dark");
    expect(cheDoTuCookie("light")).toBe("light");
    expect(cheDoTuCookie("system")).toBe("light");
    expect(cheDoTuCookie("x")).toBe("light");
    expect(cheDoTuCookie(undefined)).toBe("light");
    const layout = doc("../src/app/[locale]/layout.tsx");
    expect(layout).toContain("cheDoTuCookie");
    expect(layout).toContain("data-theme={cheDo}");
    expect(layout).not.toContain("prefers-color-scheme");
    expect(layout).not.toContain("dangerouslySetInnerHTML");
    expect(DONG_CHE_DO).toContain("cm_theme");
  });
  it("nút ở đầu trang và bản dịch không còn chế độ theo thiết bị", () => {
    const nut = doc("../src/components/ChuyenCheDo.tsx");
    expect(nut).not.toContain("system");
    for (const l of ["vi", "en"]) expect(JSON.parse(doc(`../messages/${l}.json`)).px2).not.toHaveProperty("system");
  });
  it("chuyển mượt: CSS có lớp doi-giao-dien đổi màu nền, chữ, viền; JS bật lớp rồi gỡ, bỏ qua khi giảm chuyển động", () => {
    const css = doc("../src/app/globals.css");
    expect(css).toMatch(/\.doi-giao-dien[^{]*\{[^}]*background-color 350ms[^}]*color 350ms[^}]*border-color 350ms/);
    const js = doc("../src/lib/giao_dien/che_do.ts");
    expect(js).toContain("prefers-reduced-motion: reduce");
    expect(js).toContain('classList.add("doi-giao-dien")');
    expect(js).toContain('classList.remove("doi-giao-dien")');
    expect(THOI_GIAN_CHUYEN).toBe(350);
  });
  it("màu thanh địa chỉ theo chế độ khớp --c-paper", () => {
    expect(MAU_THANH.light).toBe("#f9f5f0");
    expect(MAU_THANH.dark).toBe("#1b1613");
  });
});
