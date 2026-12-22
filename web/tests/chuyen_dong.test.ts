import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// UI10 + PX9: chuyển động tôn trọng "giảm chuyển động", không đụng LCP; PX9 bỏ mọi hiệu ứng trang trí.
const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");

/** Phần CSS nằm trong khối `@media (prefers-reduced-motion: no-preference) { ... }` đầu tiên. */
function khoiChoPhep(css: string): { trong: string; ngoai: string } {
  const bd = css.indexOf("@media (prefers-reduced-motion: no-preference)");
  let i = css.indexOf("{", bd) + 1;
  let sau = 1;
  for (; sau > 0; i++) sau += css[i] === "{" ? 1 : css[i] === "}" ? -1 : 0;
  return { trong: css.slice(bd, i), ngoai: css.slice(0, bd) + css.slice(i) };
}

describe("motion.css", () => {
  const css = doc("src/app/motion.css");
  const { trong, ngoai } = khoiChoPhep(css);

  it("được nạp từ globals.css", () => {
    expect(doc("src/app/globals.css")).toContain('@import "./motion.css";');
  });

  it("mọi @keyframes và animation có dịch chuyển chỉ nằm trong khối cho phép chuyển động", () => {
    expect(ngoai).not.toMatch(/@keyframes/);
    // Ngoài khối chỉ còn "animation: none" (bản in).
    for (const m of ngoai.matchAll(/animation\s*:\s*([^;]+);/g)) expect(m[1].trim()).toMatch(/^none/);
    expect(trong).toMatch(/@keyframes cm-page-in/);
  });

  it("nội dung trang (LCP) không bắt đầu ở opacity 0", () => {
    const trang = /@keyframes cm-page-in \{([^}]*)\}/.exec(trong)?.[1] ?? "";
    expect(trang).toMatch(/opacity:\s*0\.\d*[1-9]/);
  });

  it("PX9: không còn hiệu ứng trang trí (lấp lánh, đốm sáng, nghiêng, vệt viền, quầng sáng, hiện dần khi cuộn)", () => {
    const ma = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(ma).not.toMatch(/text-shimmer|spotlight|border-trail|\.glow|text-effect|\.reveal|scroll-progress|animation-timeline|conic-gradient/);
  });

  it("theo DESIGN.md: không kính mờ, không đếm ngược, không chữ gradient, vàng chỉ cho số bốc thăm", () => {
    const ma = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(ma).not.toMatch(/backdrop-filter|countdown|background-clip:\s*text/);
    expect(ma).not.toMatch(/var\(--draw/);
  });
});
