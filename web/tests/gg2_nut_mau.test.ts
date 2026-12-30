/**
 * GG2 (Truong, 2026-12-24): «minimizing button», «mấy cái nút đó nên nổi bật», «màu trắng hiện tại hơi sterile, research cách google sử dụng màu trắng
 * và áp dụng y đúc». Giá trị màu theo tokens của Material 3 (material-color-utilities 0.4.0, SchemeNeutral, hạt giống #c67352).
 */
import "../scripts/soi/thiet_lap";
import "../scripts/soi/a.render";
import "../scripts/soi/b.render";
import "../scripts/soi/c.render";
import "../scripts/soi/d_hs.render";
import "../scripts/soi/d_hs2.render";
import "../scripts/soi/d_ngoai.render";
import "../scripts/soi/diem_danh.render";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

const trang = vi.hoisted(() => new Map<string, string>());

// Cảnh soi dựng y như khi chụp, chỉ không cần CSS đã build và không ghi tệp: giữ HTML trong bộ nhớ.
vi.mock("../scripts/soi/khung", async () => {
  const { createElement } = await import("react");
  const { prerender } = await import("react-dom/static");
  const { NextIntlClientProvider } = await import("next-intl");
  const gia = await import("../scripts/soi/gia");
  const viMsg = (await import("../messages/vi.json")).default;
  const en = (await import("../messages/en.json")).default;
  return {
    datDuong: gia.datDuong, datRest: gia.datRest, loi: gia.loi,
    ve: async (ten: string, canh: unknown, { lang = "vi" }: { lang?: "vi" | "en" } = {}) => {
      gia.kho().lang = lang;
      const noi = typeof canh === "function" ? await canh() : canh;
      const { prelude } = await prerender(
        createElement(NextIntlClientProvider, { locale: lang, timeZone: "Asia/Ho_Chi_Minh", messages: (lang === "en" ? en : viMsg) as never, children: noi as never }),
      );
      const than = await new Response(prelude).text();
      trang.set(`${ten}_${lang}`, than);
      return than;
    },
  };
});

const goc = join(__dirname, "..");
const doc = (p: string) => readFileSync(join(goc, p), "utf8");
const tep = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? tep(join(d, f)) : [join(d, f)]));

/** Phần thấy được khi chưa chạm gì: bỏ nội dung `<details>` đóng. */
function thay(html: string): string {
  const the = /<(\/?)details\b([^>]*)>/g;
  const ngan: boolean[] = [];
  let ra = "", tu = 0, an = 0;
  for (let m = the.exec(html); m; m = the.exec(html)) {
    if (!an) ra += html.slice(tu, m.index);
    tu = the.lastIndex;
    if (!m[1]) {
      const open = /\sopen(=|\s|$)/.test(m[2]);
      ngan.push(open);
      if (!open) an++;
    } else if (!ngan.pop()) an--;
  }
  return ra + html.slice(tu);
}

const tokens = doc("src/app/tokens.css").replace(/\/\*[\s\S]*?\*\//g, "");
const khai = (s: string) => Object.fromEntries([...s.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const iToi = tokens.indexOf(':root[data-theme="dark"]');
const sang: Record<string, string> = khai(tokens.slice(0, iToi));
const toi: Record<string, string> = { ...sang, ...khai(tokens.slice(iToi)) };
const giai = (b: Record<string, string>, t: string): string => {
  const m = /^var\((--[\w-]+)\)$/.exec(b[t]);
  return m ? giai(b, m[1]) : b[t];
};

function tuyenTinh(v: string): number[] {
  const [L, C, h] = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/.exec(v)!.slice(1).map(Number);
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((x) => Math.min(1, Math.max(0, x)));
}
const hex = (v: string) => "#" + tuyenTinh(v).map((c) => Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)).toString(16).padStart(2, "0")).join("");
const sangChoi = (v: string) => { const [r, g, b] = tuyenTinh(v); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const tuongPhan = (a: string, b: string) => { const [x, y] = [sangChoi(a), sangChoi(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

describe("GG2: lớp trắng kiểu Google", () => {
  // NM1 (Truong, 2026-12-30: "Làm phương án C"): xám gần trung tính ở cả hai giao diện, thay bảng ấm của PM1 và DM1.
  const BANG: [string, string, string][] = [
    ["--surface", "#f6f6f5", "#161615"], ["--surface-raised", "#ffffff", "#252524"], ["--surface-1", "#f1f1f0", "#1c1c1b"],
    ["--surface-2", "#eeeeec", "#212120"], ["--surface-3", "#e7e7e5", "#30302f"], ["--surface-4", "#dededb", "#40403e"],
    ["--text", "#1d1d1c", "#f2f2f0"], ["--text-2", "#535351", "#c0c0bd"], ["--text-3", "#535351", "#c0c0bd"],
    ["--border-control", "#767674", "#949491"], ["--border", "#dadad7", "#424240"], ["--tonal", "#e9e9e7", "#3a3a38"], ["--on-tonal", "#282827", "#ebebe9"],
  ];
  it.each(BANG)("%s: sáng %s, đêm %s", (t, s, d) => {
    expect(hex(giai(sang, t))).toBe(s);
    expect(hex(giai(toi, t))).toBe(d);
  });
  const nen = ["--surface", "--surface-raised", "--surface-1", "--surface-2", "--surface-3"];
  const cap: [string, string, number][] = [
    ...nen.flatMap((n) => [["--text", n, 4.5], ["--text-2", n, 4.5], ["--action", n, 4.5], ["--border-control", n, 3], ["--focus", n, 3]] as [string, string, number][]),
    ["--on-action", "--action", 4.5], ["--on-action", "--action-hover", 4.5], ["--on-tonal", "--tonal", 4.5], ["--text", "--tonal", 4.5], ["--action", "--tonal", 4.5],
  ];
  it("chữ ≥ 4.5:1, viền nút và vòng focus ≥ 3:1, cả hai giao diện", () => {
    for (const [ten, b] of [["sáng", sang], ["đêm", toi]] as const)
      for (const [c, n, min] of cap) expect(tuongPhan(giai(b, c), giai(b, n)), `${ten} ${c} / ${n}`).toBeGreaterThanOrEqual(min);
  });
  it("viền nút đầy đậm hơn nền nút sáng", () => {
    expect(sangChoi(giai(sang, "--action-edge"))).toBeLessThan(sangChoi(giai(sang, "--action")));
    expect(sangChoi(giai(toi, "--action-edge"))).toBeLessThan(sangChoi(giai(toi, "--action")));
  });
});

describe("GG2: ba bậc nút", () => {
  const css = doc("src/app/globals.css");
  it("nút đầy to và đậm hơn; nút thứ hai phủ màu nhạt không viền; việc còn lại là chữ", () => {
    expect(css).toMatch(/\.btn-primary \{\s*min-height: 3\.25rem;[^}]*font-weight: 600;[^}]*border: 1\.5px solid transparent;/);
    expect(css).toMatch(/\.btn-secondary \{ background: var\(--tint\); color: var\(--on-tint\); border-color: transparent/);   // NT1: phủ màu (tinted), thay nền xám
    expect(css).toMatch(/\.link-btn \{[^}]*color: var\(--action\);[^}]*font-weight: 600;/);
  });
  it("lớp nút cũ không còn dùng", () => {
    for (const p of tep(join(goc, "src"))) if (/\.(tsx?|css)$/.test(p)) expect(readFileSync(p, "utf8"), p).not.toMatch(/\bbtn-(line|ink|sm|small)\b/);
  });
  it("mọi trang cảnh soi: nhiều nhất một nút đầy đang thấy", () => {
    expect(trang.size).toBeGreaterThan(120);
    for (const [ten, html] of trang) {
      // Trang chạy thử có một bản nút cho màn hẹp (`.demo-dock`); CSS chỉ hiện một trong hai bản.
      const h = thay(html).split('class="demo-dock"')[0];
      expect(h.match(/\bbtn-primary\b/g)?.length ?? 0, ten).toBeLessThanOrEqual(1);
    }
  });
});

describe("GG2: liên kết gạch chân, trừ khi đã có hình đứng trước (Truong, 2026-12-24 và 2026-12-29)", () => {
  const css = readFileSync(join(__dirname, "../src/app/globals.css"), "utf8");
  it("liên kết, chữ bấm được và hàng liên kết không có hình có gạch chân khi chưa rê chuột", () => {
    for (const l of [/\n  a \{[^}]*text-decoration: underline;/, /\n  \.link-btn \{[^}]*text-decoration: underline;/, /\n  \.hang-lk span:first-child \{[^}]*text-decoration: underline;/]) expect(css).toMatch(l);
  });
  it("đã có hình thì không gạch chân; rê chuột hoặc đi bằng bàn phím thì gạch chân hiện lại", () => {
    expect(css).toMatch(/\n  \.hang-lk > \.co-hinh-di:first-child, a\.cham:has\(> \.hinh-di\) \{ text-decoration-line: none; \}/);
    expect(css).toMatch(/\n  \.hang-lk:is\(:hover, :focus-visible\) > \.co-hinh-di:first-child, a\.cham:has\(> \.hinh-di\):is\(:hover, :focus-visible\) \{ text-decoration-line: underline; \}/);
  });
  it("chỉ nút, logo, chuông, menu và thanh mục được bỏ gạch chân", () => {
    const bo = [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{[^{}]*text-decoration: none[^{}]*\}/g)].map((m) => m[1].trim());
    for (const s of bo) expect(s).toMatch(/btn|brand|nav|bell-link|portal-tabs|hang-lk|menu|tile|skip|lang-switch/);
  });
});
