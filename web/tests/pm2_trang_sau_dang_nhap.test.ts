/** PM2 (Truong, 2026-12-25): trang sau đăng nhập yên hơn, thẳng mép hơn (docs/phien/PM_GIAO_THUC.md mục 4). */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const doc = (t: string) => readFileSync(resolve(__dirname, "..", t), "utf8");
const css = doc("src/app/globals.css");

describe("PM2", () => {
  it("bước đang làm của trang quản trị nền trung tính; màu đất nhạt chỉ nghĩa là «đang chọn»", () => {
    expect(css).toMatch(/\.thuat-si > li\[aria-current="step"\] \{ background: var\(--dang-lam\);/);
    // DM1: bên sáng vẫn là nền trung tính cũ; bên đêm px2 canh bước đang làm phải nổi lên.
    expect(doc("src/app/tokens.css")).toMatch(/--dang-lam:\s+var\(--surface-1\);/);
    // NM4: bước đang làm của tiến độ học kỳ không còn mảng nền (mảng làm vòng tròn thụt khỏi mép tiêu đề); nổi lên bằng vòng tròn và chữ đậm.
    expect(css).toMatch(/\.phase-step\[data-state="current"\] \{ color: var\(--text\); font-weight: 600; \}/);
    expect(css).toMatch(/\.tile\[aria-pressed="true"\] \{[^}]*var\(--selected\)/);
  });
  it("trong cổng không kẻ đường trên mục đã có tiêu đề, không lồng khung viền", () => {
    expect(css).toMatch(/\.portal \.section:has\(> :is\(h2, h3, \.section-head, \.dau-buoi\):first-child\) \{ border-block-start: 0; \}/);
    expect(css).toMatch(/\.notice \{[^}]*border: 1px solid transparent; \}/);
    expect(css).toMatch(/\.portal \.result-block, \.portal \.reg-review \{ background: var\(--surface-2\); border-color: transparent; \}/);
  });
  it("trang học kỳ: danh sách câu lạc bộ nằm trong lưới hai cột, sau cột phụ (điện thoại giữ thứ tự cũ)", () => {
    const trang = doc("src/app/[locale]/a/[org]/hoc-ky/[term]/page.tsx");
    const haiCot = trang.indexOf('className="hai-cot"'), phu = trang.indexOf('className="cot-phu"'), duoi = trang.indexOf('className="cot-duoi"');
    expect(haiCot).toBeGreaterThan(-1);
    expect(phu).toBeGreaterThan(haiCot);
    expect(duoi).toBeGreaterThan(phu);
    expect(css).toMatch(/\.hai-cot > \.cot-duoi \{ grid-area: 2 \/ 1; \}/);
  });
});
