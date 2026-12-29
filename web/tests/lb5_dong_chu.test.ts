/** LB5 (Truong, 2026-12-29): cổng trường không ngắt dòng sớm; dòng thông báo đậm, có hình và viền rõ. */
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ThongBao from "../src/components/hoc_ky/ThongBao";

const css = readFileSync("src/app/globals.css", "utf8");
describe("LB5 dòng chữ và thông báo", () => {
  it("chữ trong cổng đi hết bề ngang khung, tiêu đề không chia đều dòng", () => {
    expect(css).toMatch(/\n  \.portal \{ --measure: 80ch; \}/);
    expect(css).toMatch(/\n  \.portal :is\(h1, h2, h3\) \{ text-wrap: pretty; \}/);
  });
  it("thông báo info: câu chính đậm, có hình đứng trước, viền đậm", () => {
    const h = renderToStaticMarkup(createElement(ThongBao, { loai: "info", tieuDe: "Đã công bố." }));
    expect(h).toMatch(/<p class="notice-td"><span class="tt-dong"><svg[^>]*aria-hidden="true"/);
    expect(h).toContain("Đã công bố.");
    expect(css).toMatch(/\.notice-info \{[^}]*border-color: var\(--vien-hop\)/);
  });
  it("ok và err giữ như cũ", () => {
    expect(renderToStaticMarkup(createElement(ThongBao, { loai: "ok", tieuDe: "Xong." }))).toBe('<div class="notice notice-ok" role="status"><p>✓ Xong.</p></div>');
  });
});
