/** NM4 (Truong, 2026-12-30): «các element phải align với nhau bao gồm cả nút»; «loại bỏ tối đa eye brow text».
 *  Độ thẳng đo bằng Chromium ở `scripts/kiem-thang-hang.mjs` (CI chạy); ở đây giữ những quy tắc làm nên nó. */
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/app/globals.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

describe("NM4: thẳng hàng", () => {
  it("cột phụ bắt đầu trên mép tờ trắng, quầng không phủ lên trên mép đó", () => {
    expect(css).toMatch(/\.hai-cot > \.cot-phu \{ padding-block-start: 0; \}/);
    expect(css).toMatch(/text-box: trim-start cap alphabetic/);
    expect(css).toMatch(/\.hai-cot > \.cot-chinh, \.hai-cot > \.cot-duoi \{ box-shadow: 0 0\.625rem 1\.25rem 0\.625rem var\(--surface-raised\); \}/);
  });
  it("ô đầu và ô cuối của bảng không có đệm, nên chữ, đường kẻ và nút cùng một mép", () => {
    expect(css).toMatch(/\.table-wrap th:first-child, \.table-wrap td:first-child \{ padding-inline-start: 0; \}/);
    expect(css).toMatch(/\.table-wrap th:last-child, \.table-wrap td:last-child \{ padding-inline-end: 0; \}/);
  });
  it("phép đo chạy trong CI", () => {
    expect(existsSync("scripts/kiem-thang-hang.mjs")).toBe(true);
    expect(readFileSync("../.github/workflows/web.yml", "utf8")).toContain("node scripts/kiem-thang-hang.mjs --soi scripts/soi/out");
  });
});

describe("NM4: không dòng chữ nhỏ thừa quanh tiêu đề", () => {
  it("các trang có tiêu đề đã đủ nghĩa không còn câu dẫn", () => {
    for (const p of ["vao", "join", "faq", "how-it-works", "sign-out", "a/[org]/nhat-ky"])
      expect(readFileSync(`src/app/[locale]/${p}/page.tsx`, "utf8"), p).not.toMatch(/<\/h1>\s*<p className="(lede|muted)">/);
  });
});

describe("NM5: trang điểm danh có màu mang nghĩa", () => {
  it("có mặt xanh, không phép đỏ, có phép mực; không mượn màu vàng của số bốc thăm", () => {
    expect(css).toMatch(/\.bang-dd \.o-chon input \{[^}]*accent-color: var\(--ok\); \}/);
    expect(css).toMatch(/\.bang-dd \.o-chon input\[value="vang"\] \{ accent-color: var\(--danger\); \}/);
    expect(css).toMatch(/\.bang-dd \.o-chon input\[value="vang_phep"\] \{ accent-color: var\(--text\); \}/);
    for (const d of css.split("\n").filter((x) => x.includes(".bang-dd"))) expect(d).not.toContain("--draw");
  });
  it("chữ của mục đầu trên thanh mục thẳng với mép cột", () => {
    // DN2: mục là viên thuốc có đệm, nên mục đầu lấn ra đúng bằng phần đệm để chữ vẫn thẳng cột (cả màn rộng và màn hẹp).
    for (const k of ["--s-sm", "--s-2xs"]) expect(css).toContain(`.portal-tabs > a:first-child { margin-inline-start: calc(-1 * var(${k})); }`);
  });
});
