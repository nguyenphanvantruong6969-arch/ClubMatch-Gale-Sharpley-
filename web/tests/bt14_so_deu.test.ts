import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const doc = (f: string) => readFileSync(join(__dirname, "..", "src", f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const css = doc("app/globals.css");
/** Mọi luật CSS không lồng nhau: [bộ chọn, phần thân]. */
const luat = (s: string) => [...s.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, chon, than]) => [chon.trim(), than] as const);
const tach = (chon: string) => chon.split(",").map((c) => c.trim()).filter(Boolean);

describe("BT14: chữ số rộng bằng nhau", () => {
  const dungSoDeu = luat(css).filter(([, than]) => /font-family:\s*"so-deu"/.test(than) && !/unicode-range/.test(than)).flatMap(([chon]) => tach(chon));

  it("phông so-deu chỉ nhận mười chữ số và chỉ lấy phông có sẵn trên máy", () => {
    const mat = luat(css).filter(([chon]) => chon.endsWith("@font-face"));
    expect(mat.length).toBe(2);
    for (const [, than] of mat) {
      expect(than).toContain("unicode-range: U+0030-0039");
      expect(than).not.toContain("url(");
    }
  });

  it("tắt kern, để «11» không hẹp hơn «44»", () => {
    expect(css).toMatch(/font-family: "so-deu", var\(--font\); font-kerning: none;/);
  });

  it("mọi chỗ khai tnum hay tabular-nums đều nằm trong danh sách dùng so-deu", () => {
    const can = [css, doc("components/trang/LogoLon.css")].flatMap((s) =>
      luat(s).filter(([, than]) => /tabular-nums|"tnum"/.test(than)).flatMap(([chon]) => tach(chon)));
    expect(can.length).toBeGreaterThan(10);
    expect(can.filter((c) => !dungSoDeu.includes(c))).toEqual([]);
  });
});
