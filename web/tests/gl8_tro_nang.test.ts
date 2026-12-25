// GL8: các lỗi trợ năng đo được trên trang thật (axe-core, đích bấm, số nút tô đầy) không được quay lại.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "../src");
const doc = (p: string) => readFileSync(join(SRC, p), "utf8");
const tsx = readdirSync(SRC, { recursive: true }).map(String).filter((p) => p.endsWith(".tsx"));

describe("GL8 trợ năng", () => {
  it("nút VI / EN: tên đọc lên chứa chữ đang hiện (WCAG 2.5.3)", () => {
    expect(doc("components/LocaleSwitch.tsx")).toContain("aria-label={`${l.toUpperCase()}, ${t(l)}`}");
  });
  it("khung bảng cuộn được bằng bàn phím (WCAG 2.1.1)", () => {
    const thieu = tsx.flatMap((p) => [...doc(p).matchAll(/<div className="table-wrap[^"]*"[^>]*>/g)].filter((m) => !m[0].includes("tabIndex={0}")).map(() => p));
    expect(thieu).toEqual([]);
  });
  it("ô chọn trong bảng cao bằng một đích bấm (WCAG 2.5.8, DESIGN L4)", () => {
    expect(doc("app/globals.css")).toMatch(/\.table-wrap select \{[^}]*min-height: var\(--tap\)/);
  });
  it("lời gợi ý gắn Google không thêm nút tô đầy thứ hai vào trang (DESIGN L5)", () => {
    expect(doc("components/vao/GoiYGan.tsx")).not.toContain("btn-primary");
  });
  it("có /favicon.ico", () => {
    expect(existsSync(join(SRC, "app/favicon.ico"))).toBe(true);
  });
  it("khung chờ cao ít nhất một màn hình, để chân trang không bị đẩy đi khi nội dung về (DESIGN L18, CLS ≤ 0,1)", () => {
    expect(doc("components/trang/KhungCho.css")).toMatch(/\.khung-cho \{[^}]*min-block-size: 100svh[^}]*align-content: start/);
  });
  it("dải báo kết quả không hiện trên trang Phụ huynh: trang đó đã có nút chính và đường về kết quả (DESIGN L5)", () => {
    expect(doc("components/ket_qua/DaiKetQua.tsx")).toContain('<AnTrenTrang duoi="/phu-huynh">');
  });
});
