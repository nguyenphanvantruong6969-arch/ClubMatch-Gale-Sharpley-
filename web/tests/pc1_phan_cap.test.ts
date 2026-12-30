// PC1 (Truong, 2026-12-26: «it is missing the visual hierarchy»): trang > mục > hàng > sự kiện chính > chữ thường, mỗi bậc nhìn ra khác.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const goc = join(__dirname, "..");
const doc = (p: string) => readFileSync(join(goc, p), "utf8");
const boChuThich = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const tokens = boChuThich(doc("src/app/tokens.css"));
const css = boChuThich(doc("src/app/globals.css"));

/** Cỡ chữ (px) của một biến ở bề rộng cho trước, gốc 16px. Hiểu `Nrem` và `clamp(a, b + Cvw, c)`. */
function co(ten: string, rong: number): number {
  const v = new RegExp(`--${ten}:\\s*([^;]+);`).exec(tokens)?.[1].trim();
  if (!v) throw new Error(`thiếu --${ten}`);
  const rem = (s: string) => Number(/^([\d.]+)rem$/.exec(s.trim())![1]) * 16;
  const kep = /^clamp\(([^,]+),([^,]+)\+\s*([\d.]+)vw,([^)]+)\)$/.exec(v);
  return kep ? Math.min(rem(kep[4]), Math.max(rem(kep[1]), rem(kep[2]) + (Number(kep[3]) * rong) / 100)) : rem(v);
}

/** Thân của luật có đúng bộ chọn này (một mình hoặc trong danh sách). */
function luat(boChon: string): string {
  const ds = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].split(",").map((s) => s.trim()).includes(boChon));
  if (!ds.length) throw new Error(`không có luật cho ${boChon}`);
  return ds.map((m) => m[2]).join(";");
}
const coCua = (boChon: string) => /font-size:\s*var\(--([\w-]+)\)/.exec(luat(boChon))?.[1];

const MUC = [".portal h2", ".section > h2", ".prose h2", ".faq-group h2", ".flow-step h2", ".reg-step h2", ".sheet-title"];

describe("PC1: phân cấp chữ", () => {
  it.each([360, 1280])("ở %i px: trang > mục > hàng > sự kiện > thân bài > nhãn", (rong) => {
    const bac = ["fs-page", "fs-section", "fs-title", "fs-figure", "fs-body", "fs-label"].map((t) => co(t, rong));
    for (let i = 1; i < bac.length; i++) expect(bac[i - 1]).toBeGreaterThan(bac[i]);
  });

  it("tên trang hơn tên mục ít nhất 1,2 lần ở điện thoại và 1,5 lần ở máy tính", () => {
    expect(co("fs-page", 360) / co("fs-section", 360)).toBeGreaterThanOrEqual(1.2);
    expect(co("fs-page", 1280) / co("fs-section", 1280)).toBeGreaterThanOrEqual(1.5);
  });

  it("tên trang dùng cỡ trang; tên trang phụ (đầu gọn) giữ cỡ hàng", () => {
    expect(coCua(".page-head h1")).toBe("fs-page");
    expect(coCua(".aud h2")).toBe("fs-page");
    expect(coCua(".dau-gon h1")).toBe("fs-title");
  });

  it("tên mục cùng một cỡ; cột phụ nhỏ hơn", () => {
    for (const s of MUC) expect(coCua(s), s).toBe("fs-section");
    expect(coCua(".cot-phu h2")).toBe("fs-title");
  });

  it("trang giáo viên: tên câu lạc bộ lớn hơn số liệu, số bình thường không đậm (H7); liên kết phụ là chữ mờ nên «Điểm danh» nổi lên", () => {
    expect(coCua(".gv-hang h3")).toBe("fs-title");
    expect(luat(".gv-so")).not.toMatch(/font-weight|font-size/); // NH4: số liệu là một dòng chữ
    expect(luat(".gv-can")).toMatch(/font-weight:\s*700/);
    expect(luat(".gv-lk a.cham")).toMatch(/color:\s*var\(--text-2\)/);
    expect(luat(".footer-links a")).toMatch(/color:\s*var\(--text-2\)/);
  });

  it("hạn đăng ký là sự kiện chính: mực, đậm, cỡ số liệu, không mờ và không đỏ", () => {
    const form = doc("src/components/dang_ky/DangKyForm.tsx");
    expect(form).toMatch(/className="han">\{t\.ghep\(\(t\) => `\$\{t\("han"/);
    const han = luat(".han");
    expect(han).toMatch(/font-size:\s*var\(--fs-figure\)/);
    expect(han).toMatch(/font-weight:\s*600/);
    expect(han).toMatch(/color:\s*var\(--text\)/);
  });

  it("H6: hạn chót của học sinh không nằm trong chữ mờ", () => {
    for (const p of ["src/components/viec_can_lam/ViecCanLam.tsx", "src/app/[locale]/s/[org]/vong-2/page.tsx", "src/app/[locale]/s/[org]/khao-sat/page.tsx"]) {
      expect(doc(p), p).not.toMatch(/className="muted">\{(han\}|[^\n]*"(hanNop|hanDong|quaHan)")/);
    }
  });

  it("L18: khung chờ giữ đúng chiều cao một dòng tên trang", () => {
    expect(doc("src/components/trang/KhungCho.css")).toContain("min-block-size: calc(var(--fs-page) * var(--lh-head))");
    expect(doc("src/components/trang/KhungCho.tsx")).toContain('khoa.endsWith("diem-danh/*") ? " dau-gon"');
  });

  it("chuông không tự kẻ một dải trống đầu trang", () => {
    expect(luat(".bell-bar")).not.toMatch(/border-block-end:\s*1px/);
    expect(luat(".bell-bar")).toMatch(/padding-block:\s*0/);
  });

  it("DESIGN.md ghi bậc Trang và Mục", () => {
    const md = doc("../DESIGN.md");
    expect(md).toMatch(/\*\*Page\*\*.*--fs-page/);
    expect(md).toMatch(/\*\*Section\*\*.*--fs-section/);
  });
});
