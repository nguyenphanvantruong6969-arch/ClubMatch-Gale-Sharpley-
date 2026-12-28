// CHU1 đợt 2 (Truong, 2026-12-28: "Làm đợt 2"): chữ phóng 130 % ở 360px không đẩy trang sang ngang.
// Bản đo thật bằng Chromium: scripts/kiem-phong-chu.mjs (CI). Test này giữ các luật CSS làm nên điều đó.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
const css = doc("src/app/globals.css").replace(/\/\*[\s\S]*?\*\//g, "");

describe("CHU1 đợt 2: phóng chữ", () => {
  it("cột của đầu trang và trang chữ co được theo màn hình", () => {
    for (const s of ["\\.page-head", "\\.prose"]) expect(css, s).toMatch(new RegExp(`\\n  ${s} \\{ display: grid; grid-template-columns: minmax\\(0, 1fr\\);`));
    expect(css).toMatch(/\.cd-chon \{ display: grid; grid-template-columns: 2rem minmax\(0, 14rem\);/);
  });

  it("tiến độ lớp: chỗ hẹp so với cỡ chữ thì câu trạng thái xuống hàng dưới", () => {
    expect(css).toMatch(/\.class-progress \{[^}]*container-type: inline-size/);
    expect(css).toMatch(/@container \(max-width: 19rem\) \{ \.class-progress li/);
  });

  it("CI đo ở 130 %", () => {
    expect(doc("../.github/workflows/web.yml")).toContain("node scripts/kiem-phong-chu.mjs");
    expect(doc("scripts/kiem-phong-chu.mjs")).toMatch(/PHONG = 130/);
  });

  it("dòng giữ chỗ của báo đã nộp đậm bằng dòng hiện, nếu không có giờ sẽ lệch một dòng", () => {
    const dam = (s: string) => new RegExp(`\\${s} \\{[^}]*font-weight:\\s*(\\d+)`).exec(css)?.[1];
    expect(dam(".reg-tt-giu")).toBe(dam(".notice-ok"));
    expect(dam(".notice-ok")).toBeDefined();
  });
});
