/** SP2 lô A: hàng không nhô lên khi rê chuột, ô ví dụ một kiểu, hai lớp bề rộng ô mới. */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const thuMuc = join(__dirname, "../src/app");
const css = readdirSync(thuMuc)
  .filter((t) => t.endsWith(".css"))
  .map((t) => readFileSync(join(thuMuc, t), "utf8"))
  .join("\n")
  .replace(/\/\*[\s\S]*?\*\//g, "");

/** Mọi luật lá (bộ chọn, thân), kể cả luật nằm trong @layer hay @media. */
const luat = [...css.matchAll(/([^{};]+)\{([^{}]*)\}/g)].map((m) => ({ chon: m[1].trim(), than: m[2].trim() }));

describe("SP2 lô A", () => {
  it("A1: hàng không có bóng khi rê chuột", () => {
    const hang = /\.(notice-item|list-row|term-item|club-row|invite-card)\b[^,]*:hover/;
    const sai = luat.filter((l) => l.chon.split(",").some((c) => hang.test(c)) && /box-shadow\s*:(?!\s*none)/.test(l.than));
    expect(sai.map((l) => l.chon)).toEqual([]);
  });

  it("A2: màu và độ nghiêng của chữ ví dụ đặt đúng một lần", () => {
    const viDu = luat.filter((l) => l.chon.includes("::placeholder"));
    const datKieu = viDu.filter((l) => /(^|;)\s*(color|font-style|opacity)\s*:/.test(l.than));
    expect(datKieu.map((l) => l.chon)).toEqual(["::placeholder"]);
    expect(datKieu[0].than).toContain("font-style: italic");
    expect(datKieu[0].than).toContain("color: var(--text-2)");
    expect(datKieu[0].than).toContain("opacity: 1");
  });

  it("A3: .o-ngan giữ nguyên; .be-so và .be-vua chỉ giới hạn bề rộng", () => {
    const tim = (chon: string) => luat.filter((l) => l.chon === chon).map((l) => l.than);
    expect(tim(".o-ngan")).toEqual(["display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: var(--s-sm); align-items: start;"]);
    expect(tim(".be-so")).toEqual(["max-inline-size: 8rem;"]);
    expect(tim(".be-vua")).toEqual(["max-inline-size: 22rem;"]);
  });

  it("khoảng giữa hai ô trong biểu mẫu là --s-md (luật S2)", () => {
    expect(luat.find((l) => l.chon === ".form-grid")?.than).toContain("gap: var(--s-md)");
  });
});
