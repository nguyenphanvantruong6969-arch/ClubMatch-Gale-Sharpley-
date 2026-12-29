import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// MN3 (Truong, 2026-12-29): "so that the user can focus on the info of that card", "increase the click box".
const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

describe("MN3: chữ bấm được có vùng bấm rộng hơn chữ", () => {
  const ui = doc("src/app/ui.css");
  it("mọi chữ bấm được nới sang hai bên; hai nút cạnh nhau (cách --s-md) không chồng vùng bấm", () => {
    expect(ui).toMatch(/:where\(\.link-btn, a\.crumb, a\.cham\) \{ position: relative; \}/);
    expect(ui).toMatch(/:where\(\.link-btn, a\.crumb, a\.cham\)::after \{ content: ""; position: absolute; inset: 0 calc\(-1 \* var\(--s-xs\)\); \}/);
  });
  it("nút Chi tiết được nới thêm", () => {
    expect(ui).toMatch(/\.xt-viec \.tile-more::after \{/);
    expect(ui).toMatch(/\.tile-item \.tile-more::after \{/);
  });
});

describe("MN3: mở hộp chi tiết thì chỉ còn hộp để đọc", () => {
  const vl = doc("src/app/vat_lieu.css");
  it("nền sau hộp mờ khi máy cho phép, và tối hơn khi không làm mờ được", () => {
    expect(vl).toMatch(/\.sheet::backdrop \{ background: var\(--scrim\); -webkit-backdrop-filter: blur\(8px\); backdrop-filter: blur\(8px\); \}/);
    expect(vl.indexOf(".sheet::backdrop")).toBeGreaterThan(vl.indexOf("prefers-reduced-transparency: no-preference"));
    expect(doc("src/app/globals.css")).toMatch(/\.sheet::backdrop \{ background: var\(--scrim-dam\); \}/);
  });
  it("trang phía sau không cuộn khi hộp đang mở", () => {
    expect(doc("src/app/globals.css")).toMatch(/html:has\(\.sheet\[open\]\) \{ overflow: hidden; \}/);
  });
  it("loại câu lạc bộ và nhãn dữ kiện in đậm, màu chữ chính", () => {
    expect(doc("src/app/globals.css")).toMatch(/\.sheet-facts dt, \.sheet-body \.chip \{ color: var\(--text\);[^}]*font-weight: 700; \}/);
  });
});
