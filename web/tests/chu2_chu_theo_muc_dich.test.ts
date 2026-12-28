// CHU2 (Truong, 2026-12-28: kiểu chữ theo mục đích của trang): đọc, tra cứu, thao tác. Một họ chữ, đổi cỡ và giãn dòng.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const tokens = doc("src/app/tokens.css");
const css = doc("src/app/globals.css");
const so = (t: string) => Number.parseFloat(new RegExp(`--${t}:\\s*([^;]+);`).exec(tokens)?.[1] ?? "NaN");
const TRANG_DOC = ["src/components/ProsePage.tsx", "src/components/trang/TrangGioiThieu.tsx", ...["how-it-works", "faq", "research"].map((x) => `src/app/[locale]/${x}/page.tsx`)];

describe("CHU2: kiểu chữ theo mục đích của trang", () => {
  it("chữ để đọc lớn hơn chữ thao tác, nhỏ hơn cỡ số liệu, và thoáng dòng hơn", () => {
    expect(so("fs-read")).toBeGreaterThan(so("fs-body"));
    expect(so("fs-read")).toBeLessThan(so("fs-figure"));
    expect(so("lh-read")).toBeGreaterThan(so("lh-body"));
    // Chỉ ở cột rộng: ở 360px chữ lớn hơn làm hai ngôn ngữ lệch số dòng (BT11).
    expect(css).toMatch(/@media \(min-width: 48rem\) \{\s*\.trang-doc[^{]*\{[^}]*font-size:\s*var\(--fs-read\);\s*line-height:\s*var\(--lh-read\)/);
  });

  it("mọi trang để đọc mang lớp trang-doc; trang trong cổng thì không", () => {
    for (const p of TRANG_DOC) expect(doc(p), p).toContain('className="wrap page trang-doc"');
    expect(doc("src/app/[locale]/s/[org]/page.tsx")).not.toContain("trang-doc");
  });

  it("hàng trong bảng khít hơn đoạn văn, vẫn đủ chỗ cho dấu tiếng Việt", () => {
    expect(so("lh-row")).toBeLessThan(so("lh-body"));
    expect(so("lh-row")).toBeGreaterThanOrEqual(1.3);
    expect(css).toMatch(/\.table-wrap th, \.table-wrap td \{[^}]*line-height:\s*var\(--lh-row\)/);
  });
});
