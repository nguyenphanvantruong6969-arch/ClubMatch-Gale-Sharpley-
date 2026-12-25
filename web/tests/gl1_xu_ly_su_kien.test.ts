import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// GL1: React máy chủ ném «Event handlers cannot be passed to Client Component props» khi một trang máy chủ dựng thẻ có onClick.
// renderToStaticMarkup (các test dựng trang khác) và `next build` đều không bắt lỗi này, nên trang chỉ hỏng khi có người mở.
const SRC = join(__dirname, "..", "src");
function* tep(d: string): Generator<string> {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) yield* tep(p);
    else if (/\.tsx?$/.test(f)) yield p;
  }
}
const moi = new Map([...tep(SRC)].map((p) => [p, readFileSync(p, "utf8")]));
/** `s` mở đầu bằng chỉ thị "use client" (sau khoảng trắng và chú thích đầu tệp)? Quét tuyến tính, không regex quay lui (ReDoS). */
function laKhach(s: string): boolean {
  let i = 0;
  for (;;) {
    const c = s[i];
    if (c === " " || c === "\t" || c === "\n" || c === "\r") i++;
    else if (c === "/" && s[i + 1] === "/") { i += 2; while (i < s.length && s[i] !== "\n") i++; }
    else if (c === "/" && s[i + 1] === "*") { i += 2; const e = s.indexOf("*/", i); i = e === -1 ? s.length : e + 2; }
    else break;
  }
  return s.startsWith('"use client"', i) || s.startsWith("'use client'", i);
}

/** Tệp mà `p` nhập (chỉ trong src, bỏ `import type`). */
function nhap(p: string, s: string): string[] {
  const ra: string[] = [];
  for (const m of s.matchAll(/^(?:import|export)\s+(?!type\b)[^;]*?from\s+["']([^"']+)["']/gm)) {
    const goc = m[1].startsWith("@/") ? join(SRC, m[1].slice(2)) : m[1].startsWith(".") ? join(p, "..", m[1]) : null;
    if (!goc) continue;
    const t = [goc, `${goc}.tsx`, `${goc}.ts`, join(goc, "index.ts"), join(goc, "index.tsx")].find((x) => moi.has(x));
    if (t) ra.push(t);
  }
  return ra;
}

describe("GL1: trang máy chủ không dựng thẻ có trình xử lý sự kiện", () => {
  it("mọi tệp chạy trên máy chủ (từ page / layout, dừng ở «use client») không có onClick, onChange…", () => {
    const hang = [...moi.keys()].filter((p) => /[\\/](page|layout|loading|not-found|template)\.tsx$/.test(p) && !laKhach(moi.get(p)!));
    expect(hang.length).toBeGreaterThan(30);
    const thay = new Set(hang);
    const loi: string[] = [];
    while (hang.length) {
      const p = hang.pop()!;
      const s = moi.get(p)!;
      if (/\son[A-Z]\w*=\{/.test(s)) loi.push(relative(SRC, p));
      for (const c of nhap(p, s)) if (!thay.has(c) && !laKhach(moi.get(c)!)) { thay.add(c); hang.push(c); }
    }
    expect(loi).toEqual([]);
  });
});
