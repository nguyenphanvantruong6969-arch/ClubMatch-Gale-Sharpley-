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
for (const nen of ["--surface", "--surface-raised", "--surface-1", "--surface-2", "--surface-3"]) {
  for (const chu of ["--text", "--text-2", "--text-3", "--action"]) CAP.push([chu, nen, 4.5]);
  CAP.push(["--focus", nen, 3], ["--border-control", nen, 3]);
}
CAP.push(["--on-tonal", "--tonal", 4.5], ["--border-control", "--surface-4", 3]);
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
    canvas: "--c-surface", sheet: "--c-lowest", "container-low": "--c-low", container: "--c-container", "container-high": "--c-high",
    "container-highest": "--c-highest", "on-surface": "--c-on-surface", "on-surface-variant": "--c-on-variant", outline: "--c-outline",
    "outline-variant": "--c-outline-variant", tonal: "--c-tonal", "on-tonal": "--c-on-tonal", "kiln-clay": "--c-clay",
    "kiln-clay-deep": "--c-clay-deep", "ledger-moss": "--c-moss", "moss-wash": "--c-moss-wash",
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
      const r = tuongPhan(giai(bang, chu), giai(bang, nen));
      expect(r, `${chu} / ${nen} = ${r.toFixed(2)}`).toBeGreaterThanOrEqual(min);
    });
  }
});

// GG2: chữ mờ (--text-3) nay là on-surface-variant, đạt 4.5 trên mọi mặt phẳng (các cặp ở trên), nên bỏ luật đổi --text-3 cũ.
describe("PX2 bộ token đêm", () => {
  it("chỉ còn MỘT khối đêm (đặt bằng data-theme), không còn theo hệ thống", () => {
    expect(tokens).not.toContain("prefers-color-scheme");
    expect(tokens).not.toContain(':root:not([data-theme="light"])');
    expect(tokens.match(/^\s*color-scheme:\s*dark;/gm)?.length).toBe(1);
  });
  it("đổi cả bóng, lớp phủ và color-scheme", () => {
    for (const k of ["--shadow-lift", "--scrim", "--c-surface", "--c-on-surface", "--c-clay-deep"]) expect(toi[k], k).toBeTruthy();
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
  it("PX23: có View Transition thì giao diện mới lan ra từ nút; không chạy khi giảm chuyển động", () => {
    const js = doc("../src/lib/giao_dien/che_do.ts");
    expect(js.indexOf("prefers-reduced-motion: reduce")).toBeLessThan(js.indexOf("document.startViewTransition(dat)"));
    const ui = doc("../src/app/ui.css");
    expect(ui).toMatch(/\.doi-che::view-transition-new\(root\)[^}]*px-lan/);
    expect(ui.indexOf("px-lan")).toBeGreaterThan(ui.indexOf("prefers-reduced-motion: no-preference"));
  });
  it("màu thanh địa chỉ theo chế độ khớp --c-surface", () => {
    expect(MAU_THANH.light).toBe("#f8f7f5");
    expect(MAU_THANH.dark).toBe("#161312");
  });
});

// DM1 (Truong, 2026-12-26): giao diện đêm ngang giao diện sáng. Luật L14, L15, L8 ở DESIGN.md mục 8.
const dem = { ...sang, ...toi };
const doSang = (ten: string) => Number(/^oklch\(\s*([\d.]+)/.exec(giai(dem, ten))![1]);
/** L* của CIE, tính từ độ chói. */
const lSao = (ten: string) => { const y = luong(giai(dem, ten)); return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y; };
/** Vai mới của DM1 và giá trị bên sáng: đúng token mà luật CSS dùng trước đó, nên bên sáng không đổi. */
const VAI_MOI: Record<string, string> = {
  "--hinh-lon": "var(--brand)", "--hinh-dam": "var(--text)", "--hinh-nhat": "var(--selected)", "--dang-lam": "var(--surface-1)", "--cham-xep": "var(--ok)",
  "--noi": "var(--surface-raised)", "--khung": "var(--surface-3)",
};

describe("DM1 giao diện đêm: mặt phẳng, bậc chữ, hình trang trí", () => {
  it("L14: càng gần người đọc càng sáng; tờ chính hơn nền trang 3 đến 8 L*", () => {
    const bac = ["--surface", "--surface-2", "--surface-raised", "--surface-3"];
    for (let i = 1; i < bac.length; i++) expect(doSang(bac[i]), `${bac[i]} phải sáng hơn ${bac[i - 1]}`).toBeGreaterThan(doSang(bac[i - 1]));
    const hon = lSao("--surface-raised") - lSao("--surface");
    expect(hon).toBeGreaterThanOrEqual(3);
    expect(hon).toBeLessThanOrEqual(8);
  });
  it.each(["--surface", "--surface-2", "--surface-raised", "--surface-3"])("chữ thân và chữ mờ ≥ 7:1 trên %s", (nen) => {
    for (const chu of ["--text", "--text-2"]) expect(tuongPhan(giai(dem, chu), giai(dem, nen)), chu).toBeGreaterThanOrEqual(7);
  });
  it("trình đơn và thông báo nổi (--noi) sáng hơn tờ chính; vạch khung chờ cách tờ 6 đến 11 L*", () => {
    expect(doSang("--noi")).toBeGreaterThan(doSang("--surface-raised"));
    for (const bang of [sang, dem]) {
      const l = (t: string) => 116 * Math.cbrt(luong(giai(bang, t))) - 16;
      const cach = Math.abs(l("--khung") - l("--surface-raised"));
      expect(cach).toBeGreaterThanOrEqual(6);
      expect(cach).toBeLessThanOrEqual(11);
    }
  });
  it("chữ thân tách rõ khỏi chữ mờ (tỉ số ≥ 1.6)", () => {
    expect(tuongPhan(giai(dem, "--text"), giai(dem, "--text-2"))).toBeGreaterThanOrEqual(1.6);
  });
  it("nút phụ và trạng thái đã chọn không chung một màu", () => {
    expect(giai(dem, "--tonal")).not.toBe(giai(dem, "--selected"));
  });
  it.each(["--hinh-lon", "--hinh-dam", "--hinh-nhat"])("L8: %s dưới L* 35, không chói hơn nút chính", (ten) => {
    expect(lSao(ten)).toBeLessThan(35);
  });
  it.each(Object.entries(VAI_MOI))("%s: bên sáng vẫn là %s, bên đêm có giá trị riêng", (ten, cu) => {
    expect(sang[ten]).toBe(cu);
    expect(toi[ten], `đêm thiếu ${ten}`).toBeTruthy();
  });
  it.each(["--text", "--text-2", "--action"])("bước đang làm: %s trên --dang-lam ≥ 4.5 ở cả hai giao diện", (chu) => {
    for (const bang of [sang, dem]) expect(tuongPhan(giai(bang, chu), giai(bang, "--dang-lam"))).toBeGreaterThanOrEqual(4.5);
  });
});

// Truong, 2026-12-27: đĩa giữ màu cam thương hiệu; thẻ chữ phải thấy ngay nhờ viền mực, ở cả hai giao diện.
describe("DM1 logo mở đầu: đĩa cam, thẻ chữ viền mực", () => {
  const BANG = [["sáng", sang], ["đêm", dem]] as const;
  it.each(BANG)("%s: đĩa là màu thương hiệu; viền thẻ ≥ 4.5:1 với đĩa và ≥ 7:1 với thẻ", (_, b) => {
    expect(b["--logo-dia"]).toBe("var(--brand)");
    expect(tuongPhan(giai(b, "--logo-vien"), giai(b, "--logo-dia"))).toBeGreaterThanOrEqual(4.5);
    expect(tuongPhan(giai(b, "--logo-vien"), giai(b, "--logo-the"))).toBeGreaterThanOrEqual(7);
  });
  it.each(BANG)("%s: thẻ được chọn ≥ 4.5:1 với đĩa", (_, b) => {
    expect(tuongPhan(giai(b, "--logo-chon"), giai(b, "--logo-dia"))).toBeGreaterThanOrEqual(4.5);
  });
  it.each(BANG)("%s: chữ trên thẻ ≥ 7:1, thẻ được chọn ≥ 7:1, chữ phụ và số ≥ 4.5:1", (_, b) => {
    expect(tuongPhan(giai(b, "--logo-chu"), giai(b, "--logo-the"))).toBeGreaterThanOrEqual(7);
    expect(tuongPhan(giai(b, "--logo-chon-chu"), giai(b, "--logo-chon"))).toBeGreaterThanOrEqual(7);
    for (const t of ["--logo-phu", "--logo-so"]) expect(tuongPhan(giai(b, t), giai(b, "--logo-the")), t).toBeGreaterThanOrEqual(4.5);
  });
});
