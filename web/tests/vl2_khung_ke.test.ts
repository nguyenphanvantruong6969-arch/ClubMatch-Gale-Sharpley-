import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// VL2 (Truong, 2026-12-28, trang mẫu dub.co): mở đầu căn giữa, khung kẻ mảnh, ô ghép liền; chỉ ở trang chủ.
const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
const css = doc("src/app/khung_ke.css").replace(/\/\*[\s\S]*?\*\//g, "");
const trang = doc("src/app/[locale]/page.tsx");

describe("VL2: khung kẻ của trang chủ", () => {
  it("chỉ chạm vào trang chủ: mọi luật bắt đầu từ .hero, .loi-ich hoặc main có .hero", () => {
    const chon = [...css.matchAll(/([^{};]+)\{(?=[^{}]*\})/g)].flatMap((m) => m[1].trim().split(/,\s*(?![^(]*\))/));
    expect(chon.length).toBeGreaterThan(10);
    for (const c of chon) expect(c).toMatch(/^(\.hero|\.loi-ich|main:has\(> \.hero\))/);
  });
  it("lời mở đầu đứng trước sân khấu, và logo nằm trong sân khấu", () => {
    const vt = ['id="hero-h"', 'className="hero-actions"', 'className="hero-ways"', 'className="hero-san"', "<LogoLon />"].map((x) => trang.indexOf(x));
    expect(vt.every((v) => v > 0)).toBe(true);
    expect(vt).toEqual([...vt].sort((a, b) => a - b));
  });
  it("đường kẻ trang trí không chặn chuột, và chữ của phiếu trong logo không bị căn giữa theo", () => {
    expect(css.slice(css.indexOf(".hero::before {")).split("}")[0]).toContain("pointer-events: none");
    expect(css).not.toMatch(/\.hero chu-n/);
  });
  it("VL4 (Truong, 2026-12-28): các phần phân nhau bằng dải màu nền, không đường kẻ ngang hay dọc", () => {
    for (const f of ["globals.css", "ui.css", "vat_lieu.css", "khung_ke.css"]) expect(doc(`src/app/${f}`), f).not.toMatch(/\.aud( \+ \.aud)? \{[^}]*border/);
    expect(css).not.toMatch(/border-inline|main:has\(> \.hero\)::after/);
    expect(css).toMatch(/main:has\(> \.hero\) > \.aud:nth-of-type\(even\) \{ background: var\(--am-2\);/);
  });
  it("chỉ dùng màu trong bộ token, không bóng, không góc bo mới", () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|oklch|box-shadow|border-radius: (?!0)/i);
  });
});
