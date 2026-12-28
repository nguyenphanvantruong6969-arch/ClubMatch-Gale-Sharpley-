// CHU1 đợt 1 (Truong, 2026-12-28: "Làm đợt 1"): bề rộng đoạn văn, giãn dòng cho dấu tiếng Việt, độ đậm chữ nhấn, chữ dài không đẩy trang.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const tokens = doc("src/app/tokens.css");
const css = doc("src/app/globals.css");
const token = (t: string) => new RegExp(`--${t}:\\s*([^;]+);`).exec(tokens)?.[1].trim();

/** Thân của mọi luật có đúng bộ chọn này. */
function luat(boChon: string): string {
  const ds = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].split(",").map((s) => s.trim()).includes(boChon));
  if (!ds.length) throw new Error(`không có luật cho ${boChon}`);
  return ds.map((m) => m[2]).join(";");
}

describe("CHU1: nhịp chữ", () => {
  it("đoạn văn không quá 80 ký tự: số 0 của Be Vietnam Pro rộng 0,676em, chữ thường trung bình 0,5em", () => {
    const ch = Number(/^([\d.]+)ch$/.exec(token("measure")!)![1]);
    expect((ch * 0.676) / 0.5).toBeLessThanOrEqual(80);
    expect((ch * 0.676) / 0.5).toBeGreaterThanOrEqual(60);
  });

  it("tiêu đề lớn đủ chỗ cho dấu hai dòng, cùng một giãn dòng", () => {
    expect(Number(token("lh-head"))).toBeGreaterThanOrEqual(1.25);
    for (const s of [".page-head h1", ".aud h2", ".hero h1", ".o-chinh h3", ".truong-grid h2"]) expect(luat(s), s).toMatch(/line-height:\s*var\(--lh-head\)/);
    for (const s of [".page-head h1", ".aud h2", ".hero h1", ".o-chinh h3"]) expect(luat(s), s).toMatch(/letter-spacing:\s*var\(--ls-head\)/);
    // Thưa hơn thì câu mở đầu trang chủ thêm một dòng ở 360px và thanh cookie che nút chính (luật V16).
    expect(token("ls-head")).toMatch(/^-0\.02em$/);
  });

  it("tên trong danh sách không dùng giãn dòng của đoạn văn", () => {
    for (const s of [".club-row-name", ".tile-name", ".check-name"]) expect(luat(s), s).toMatch(/line-height:\s*var\(--lh-title\)/);
  });

  it("chữ nhấn 600, nhẹ hơn tiêu đề 700; đầu bảng 500 như nhãn", () => {
    expect(luat("strong")).toMatch(/font-weight:\s*600/);
    expect(luat("b")).toMatch(/font-weight:\s*600/);
    expect(luat("thead th")).toMatch(/font-weight:\s*500/);
  });

  it("phóng chữ: chữ dài xuống dòng, ô nhập co theo khung", () => {
    for (const s of ["h1", "h2", "h3", "p"]) expect(luat(s), s).toMatch(/overflow-wrap:\s*break-word/);
    expect(luat(":where(.field > *)")).toMatch(/min-inline-size:\s*0;\s*max-inline-size:\s*100%/);
  });
});
