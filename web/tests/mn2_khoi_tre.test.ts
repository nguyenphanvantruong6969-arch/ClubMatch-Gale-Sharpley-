import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// MN2: khối ở góc thẻ lợi ích trễ nhẹ khi vuốt dải thẻ. Chỉ khối trang trí dời, chữ thì không.
const css = readFileSync(join(__dirname, "..", "src/components/trang/KhoiHinh.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

describe("MN2: khối trễ theo dải thẻ", () => {
  it("chỉ chạy khi cho phép chuyển động và trình duyệt có dòng thời gian cuộn", () => {
    const o = css.indexOf(".dt-dai");
    expect(css.indexOf("@media (prefers-reduced-motion: no-preference)")).toBeLessThan(o);
    expect(css.indexOf("@supports ((animation-timeline: view())")).toBeLessThan(o);
  });
  it("gắn vào khối ::after, không gắn vào thẻ hay chữ", () => {
    const ds = [...css.matchAll(/([^{}]+)\{[^{}]*animation: kh-tre/g)].map((m) => m[1].trim());
    expect(ds).toEqual([".dt-dai > .o[data-hinh]::after"]);
  });
  it("thẻ nằm trọn trong dải thì khối ở đúng chỗ", () => {
    expect(css).toMatch(/entry 100%, exit 0% \{ translate: 0 0; \}/);
    expect(css).toMatch(/\.dt-dai > \.o \{[^}]*view-timeline-inset: 0px/);
  });
});
