/**
 * NM1 (Truong, 2026-12-30: "màu đất nung của chúng ta nhìn hơi AI", "Làm phương án C"): nền gần trung tính, nút và liên kết màu mực,
 * đất nung chỉ còn ở logo, hình của logo và mốc trong hình số liệu. DESIGN.md mục 2.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const src = join(__dirname, "../src");
const sach = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const tokens = sach(readFileSync(join(src, "app/tokens.css"), "utf8"));
const iDem = tokens.indexOf(':root[data-theme="dark"]');
const khai = (s: string) => Object.fromEntries([...s.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()])) as Record<string, string>;
const sang = khai(tokens.slice(0, iDem));
const dem = { ...sang, ...khai(tokens.slice(iDem)) };
const giai = (b: Record<string, string>, t: string): string => { const m = /^var\((--[\w-]+)\)$/.exec(b[t]); return m ? giai(b, m[1]) : b[t]; };
/** Độ đậm màu (chroma) của OKLCH: 0 là xám hoàn toàn. */
const dam = (v: string) => Number(/^oklch\(\s*[\d.]+\s+([\d.]+)/.exec(v)![1]);
const luat = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".css") && !f.endsWith("tokens.css"))
  .flatMap((f) => [...sach(readFileSync(join(src, f), "utf8")).matchAll(/([^{};]+)\{([^{}]*)\}/g)].map((m) => ({ chon: m[1].trim(), than: m[2] })));

describe("NM1: nền trung tính, nút mực, đất nung là của logo", () => {
  const XAM = ["--nen", "--surface", "--surface-raised", "--surface-1", "--surface-2", "--surface-3", "--surface-4", "--text", "--text-2", "--border", "--border-control",
    "--tonal", "--on-tonal", "--selected", "--action", "--action-hover", "--am-to", "--am-2", "--am-tonal", "--am-vien", "--o-toi", "--o-quang-toi", "--o-quang-sang"];
  it.each(XAM)("%s gần như không có màu ở cả hai giao diện", (t) => {
    for (const b of [sang, dem]) expect(dam(giai(b, t))).toBeLessThanOrEqual(0.006);
  });
  it("nút và liên kết là màu chữ; logo vẫn là đất nung", () => {
    for (const b of [sang, dem]) {
      expect(giai(b, "--action")).toBe(giai(b, "--text"));
      expect(dam(giai(b, "--brand"))).toBeGreaterThan(0.1);
    }
  });
  it("màu số liệu chỉ dùng trong hình số liệu và dải đồi ở chân trang", () => {
    const dung = luat.filter((l) => l.than.includes("var(--so-lieu)"));
    expect(dung.length).toBeGreaterThan(0);
    for (const l of dung) expect(l.chon).toMatch(/^\.(mp-truong|gy-|doi-)/);
  });
  it("màu logo không lên nút, liên kết hay nền chữ", () => {
    for (const l of luat.filter((x) => x.than.includes("var(--brand)"))) expect(l.chon).toMatch(/^\.(kh-|doi-|dc$)|^@theme/);
  });
  it("nút ngày đang chọn có nền màu chữ nên dùng lớp phủ đậm, nếu không bấm sẽ không thấy đổi", () => {
    expect(readFileSync("src/app/bam.css", "utf8")).toMatch(/\.reg-ngay button\[aria-current="true"\] \{ --bam-mau: var\(--press-dam\); \}/);
  });
});
