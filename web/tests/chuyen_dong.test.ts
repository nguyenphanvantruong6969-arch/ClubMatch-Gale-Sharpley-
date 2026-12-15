import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { tachTu } from "@/components/chuyen_dong/ChuHienTungTu";
import { gocNghieng, lechNamCham } from "@/lib/chuyen_dong/tro_chuot";

// UI10: chuyển động tôn trọng "giảm chuyển động", không đụng LCP, phép tính theo con trỏ luôn bị kẹp.
const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");

/** Phần CSS nằm trong khối `@media (prefers-reduced-motion: no-preference) { ... }` đầu tiên. */
function khoiChoPhep(css: string): { trong: string; ngoai: string } {
  const bd = css.indexOf("@media (prefers-reduced-motion: no-preference)");
  let i = css.indexOf("{", bd) + 1;
  let sau = 1;
  for (; sau > 0; i++) sau += css[i] === "{" ? 1 : css[i] === "}" ? -1 : 0;
  return { trong: css.slice(bd, i), ngoai: css.slice(0, bd) + css.slice(i) };
}

describe("motion.css", () => {
  const css = doc("src/app/motion.css");
  const { trong, ngoai } = khoiChoPhep(css);

  it("được nạp từ globals.css", () => {
    expect(doc("src/app/globals.css")).toContain('@import "./motion.css";');
  });

  it("mọi @keyframes và animation có dịch chuyển chỉ nằm trong khối cho phép chuyển động", () => {
    expect(ngoai).not.toMatch(/@keyframes/);
    // Ngoài khối chỉ còn "animation: none" (bản in).
    for (const m of ngoai.matchAll(/animation\s*:\s*([^;]+);/g)) expect(m[1].trim()).toMatch(/^none/);
    expect(trong).toMatch(/@keyframes cm-reveal/);
  });

  it("chữ tiêu đề (LCP) không bắt đầu ở opacity 0", () => {
    const k = /@keyframes cm-word-in \{([^}]*)\}/.exec(trong)?.[1] ?? "";
    expect(k).toMatch(/opacity:\s*0\.\d*[1-9]/);
    const trang = /@keyframes cm-page-in \{([^}]*)\}/.exec(trong)?.[1] ?? "";
    expect(trang).not.toMatch(/opacity:\s*0;/);
  });

  it("dải sáng (mask) luôn phủ hết chữ: lặp ngang, không no-repeat (chữ không bị mất nửa)", () => {
    const k = /\.text-shimmer \{([^}]*)\}/.exec(trong)?.[1] ?? "";
    expect(k).toMatch(/mask:[^;]*repeat-x/);
    expect(k).not.toMatch(/no-repeat/);
  });

  it("hiệu ứng cuộn chỉ bật khi trình duyệt hỗ trợ", () => {
    expect(trong).toMatch(/@supports \(animation-timeline: view\(\)\)/);
  });

  it("theo DESIGN.md: không kính mờ, không đếm ngược, không chữ gradient, vàng chỉ cho số bốc thăm", () => {
    const ma = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(ma).not.toMatch(/backdrop-filter|countdown|background-clip:\s*text/);
    expect(ma).not.toMatch(/var\(--draw/);
  });
});

describe("thành phần theo con trỏ", () => {
  for (const f of ["src/components/chuyen_dong/Spotlight.tsx", "src/components/chuyen_dong/HieuUngTroChuot.tsx"]) {
    it(`${f} kiểm chuột chính xác và giảm chuyển động`, () => {
      expect(doc(f)).toContain("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    });
  }

  it("góc nghiêng bị kẹp trong ±6 độ, giá trị lạ về 0", () => {
    expect(gocNghieng(0, 0)).toEqual({ x: 0, y: 0 });
    expect(gocNghieng(5, -5)).toEqual({ x: 6, y: 6 });
    expect(gocNghieng(-0.5, 0.5)).toEqual({ x: -6, y: -6 });
    expect(gocNghieng(Number.NaN, Infinity)).toEqual({ x: 0, y: 0 });
  });

  it("nam châm lệch tối đa 8 px", () => {
    expect(lechNamCham(10, -10)).toEqual({ x: 2.5, y: -2.5 });
    expect(lechNamCham(1000, -1000)).toEqual({ x: 8, y: -8 });
  });
});

describe("TextEffect", () => {
  it("tách từ, giữ khoảng trắng ở cuối từ để ghép lại đúng câu", () => {
    const c = "Mỗi kết quả  đều có lý do.";
    expect(tachTu(c)).toEqual(["Mỗi ", "kết ", "quả  ", "đều ", "có ", "lý ", "do."]);
    expect(tachTu(c).join("")).toBe(c);
  });
});
