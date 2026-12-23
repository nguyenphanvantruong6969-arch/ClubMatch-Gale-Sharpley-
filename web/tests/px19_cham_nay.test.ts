import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// PX19 (Truong, 2026-12-23): khối cơ bản, phóng to nhỏ và phản hồi khi chạm ở các ô lợi ích.
const doc = (p: string) => readFileSync(join(__dirname, "..", "src/components/trang", p), "utf8");
const css = doc("ChamNay.css").replace(/\/\*[\s\S]*?\*\//g, "");
const moc = css.indexOf("@media (prefers-reduced-motion: no-preference)");

describe("PX19: chạm vào là có phản hồi", () => {
  it("giảm chuyển động: ngoài khối cho phép chỉ đổi màu, không phóng, không tự chạy", () => {
    expect(moc).toBeGreaterThan(0);
    expect(css.slice(0, moc)).not.toMatch(/scale|translate|animation/);
    expect(css).not.toMatch(/@keyframes|animation/);
  });
  it("hiệu ứng khi rê chỉ dành cho chuột, để điện thoại không bị kẹt trạng thái", () => {
    const re = css.indexOf("@media (hover: hover) and (pointer: fine)");
    expect(css.indexOf(":hover")).toBeGreaterThan(re);
    expect(css.lastIndexOf(":hover")).toBeLessThan(css.indexOf(".o[data-cham] { scale"));
  });
  it("lò xo có đường dự phòng cho trình duyệt chưa hỗ trợ linear()", () => {
    expect(css).toMatch(/@supports \(transition-timing-function: linear\(0, 1\)\)/);
    expect(css).toContain("scale var(--nay) var(--ease-out)");
  });
  it("năm ô nhỏ có năm khối hình khác nhau, chỉ dùng màu trong bộ token", () => {
    const hinh = [...doc("LoiIch.tsx").match(/const HINH = \{([^}]*)\}/)![1].matchAll(/"([a-z-]+)"/g)].map((m) => m[1]);
    expect(new Set(hinh).size).toBe(5);
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|oklch|gradient|box-shadow: [^v]/i);
  });
  it("vuốt để cuộn không tính là chạm", () => {
    const x = doc("LuoiCham.tsx");
    expect(x).toContain("onPointerCancel={tat}");
    expect(x).toMatch(/pointerType === "touch"\) cho\.current = window\.setTimeout\(bat, CHO_CUON\)/);
  });
});
