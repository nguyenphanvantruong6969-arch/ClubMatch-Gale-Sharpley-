/** NT1 (Truong, 2026-12-30): «bất cứ cái nút nào cũng không được quá 5 từ và tuyệt đối k được break giữa chừng». */
import "../scripts/soi/thiet_lap";
import "../scripts/soi/a.render";
import "../scripts/soi/b.render";
import "../scripts/soi/c.render";
import "../scripts/soi/d_hs.render";
import "../scripts/soi/d_hs2.render";
import "../scripts/soi/d_ngoai.render";
import "../scripts/soi/diem_danh.render";
// @ts-expect-error jsdom không kèm kiểu
import { JSDOM } from "jsdom";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

const trang = vi.hoisted(() => new Map<string, string>());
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

const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
const soTu = (s: string) => s.split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).length;

/** Màu của một token sau color-mix trong oklab, để đo tương phản chữ trên nền phủ. */
function mau(toi: boolean) {
  const css = doc("src/app/tokens.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const i = css.indexOf(':root[data-theme="dark"]');
  const khai = (s: string) => Object.fromEntries([...s.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  const b: Record<string, string> = toi ? { ...khai(css.slice(0, i)), ...khai(css.slice(i)) } : khai(css.slice(0, i));
  const lab = (v: string): number[] => {
    const ref = /^var\((--[\w-]+)\)$/.exec(v);
    if (ref) return lab(b[ref[1]]);
    const mix = /^color-mix\(in oklab, var\((--[\w-]+)\) (\d+)%, var\((--[\w-]+)\)\)$/.exec(v);
    if (mix) { const p = Number(mix[2]) / 100, x = lab(b[mix[1]]), y = lab(b[mix[3]]); return x.map((n, k) => n * p + y[k] * (1 - p)); }
    const [L, C, h] = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/.exec(v)!.slice(1).map(Number);
    return [L, C * Math.cos((h * Math.PI) / 180), C * Math.sin((h * Math.PI) / 180)];
  };
  return (t: string) => {
    const [L, a, bb] = lab(b[t]);
    const l = (L + 0.3963377774 * a + 0.2158037573 * bb) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * bb) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * bb) ** 3;
    const [r, g, bl] = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((x) => Math.min(1, Math.max(0, x)));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
}

describe("NT1: nút phủ màu, không xuống dòng", () => {
  const css = doc("src/app/globals.css");
  it("nút, chữ bấm được và việc mở ra đều giữ nhãn trên một dòng", () => {
    for (const l of [/\n  \.btn \{[^}]*white-space: nowrap;/, /\n  \.link-btn \{[^}]*white-space: nowrap;/, /\n  \.gy-mo > summary \{[^}]*white-space: nowrap;/]) expect(css).toMatch(l);
    // Ngoại lệ duy nhất: chữ phóng to tới mức khổ trang dưới 19rem thì cho xuống dòng, để nhãn không tràn khỏi màn hình (CHU1).
    const phong = /@container trang \(max-width: 19rem\) \{[\s\S]*?\n\}/.exec(css);
    expect(phong).toBeTruthy();
    expect(css.replace(phong![0], "")).not.toMatch(/\.btn[^{}]*\{[^}]*(white-space: normal|text-wrap: balance)/);
  });
  it("chữ trên nền phủ đạt 4.5:1 ở cả hai giao diện", () => {
    for (const toi of [false, true]) {
      const y = mau(toi);
      const [a, b] = [y("--on-tint"), y("--tint")].sort((p, q) => q - p);
      expect((a + 0.05) / (b + 0.05), toi ? "đêm" : "sáng").toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("NT1: nhãn nút ngắn", () => {
  it("nhãn đổi giai đoạn tối đa 5 từ", async () => {
    for (const lang of ["vi", "en"]) {
      const m = JSON.parse(doc(`messages/${lang}.json`)).hocKy;
      for (const s of [...Object.values<string>(m.nutSang), m.chiTiet.quayVe as string]) expect(soTu(s), s).toBeLessThanOrEqual(5);
    }
  });
  it("mọi nút trên mọi cảnh soi có nhãn tối đa 5 từ", () => {
    expect(trang.size).toBeGreaterThan(120);
    const dai = new Set<string>();
    for (const [ten, html] of trang) {
      const d = new JSDOM(html).window.document;
      for (const n of d.querySelectorAll(".btn, button.link-btn, .gy-mo > summary")) {
        const ban = n.cloneNode(true) as Element;
        ban.querySelectorAll(".visually-hidden, [data-an], [aria-hidden=true], .ten-phu").forEach((x) => x.remove());
        const chu = (ban.textContent ?? "").replace(/\s+/g, " ").trim();
        if (soTu(chu) > 5) dai.add(`${ten.slice(-2)}: ${chu}`);
      }
    }
    expect([...dai].sort()).toEqual([]);
  });
});

describe("NT2: ít nút nhất, mọi nút một cỡ", () => {
  const css = doc("src/app/globals.css");
  it("trong thân trang chỉ nút đầy là nút, cùng rộng cùng cao", () => {
    expect(css).toMatch(/\nmain \.btn-primary:not\(\.demo-dock \*\), [^{]*\{\s*inline-size: min\(var\(--nut-rong\), [^;]+;[^}]*min-block-size: var\(--nut-cao\)/);
    expect(css).toMatch(/\nmain \.btn-secondary:not\(\[aria-pressed\]\)[^{]*\{[^}]*background-color: transparent;[^}]*text-decoration: underline/);
  });
  it("trên điện thoại nút đầy rộng hết khung, trừ thanh nút dính đáy (NM8)", () => {
    expect(css).toMatch(/@media \(max-width: 39\.99rem\) \{\s*main \.btn-primary:not\(\.demo-dock \*, \.action-bar \*\), [^{]*\{ inline-size: 100%; flex-basis: 100%; \}/);
  });
  it("việc mở ra là chữ, không phải nút", () => {
    expect(/\n  \.gy-mo > summary \{([^}]*)\}/.exec(css)![1]).not.toMatch(/background|padding-inline/);
  });
});
