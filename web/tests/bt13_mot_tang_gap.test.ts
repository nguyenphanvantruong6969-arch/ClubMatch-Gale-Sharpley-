import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// BT13 (luật L25): trang học kỳ không gập trong gập.
const trang = readFileSync(join(__dirname, "..", "src/app/[locale]/a/[org]/hoc-ky/[term]/page.tsx"), "utf8");

describe("BT13: trang học kỳ", () => {
  it("không hàng gập nào chứa thêm một <details>", () => {
    const hang = [...trang.matchAll(/<HangGap\b[\s\S]*?<\/HangGap>/g)].map((m) => m[0]);
    expect(hang.length).toBeGreaterThan(2);
    for (const h of hang) expect(h).not.toMatch(/<details\b/);
  });
});
