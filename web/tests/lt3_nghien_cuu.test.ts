import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { tenTepNghienCuu } from "@/lib/luu_giu/nghien_cuu";

describe("LT3 bản xuất nghiên cứu", () => {
  it("tên tệp không lộ tên trường / học kỳ", () => {
    expect(tenTepNghienCuu("0123456789abcdef-x", new Date("2026-12-20T10:00:00Z"))).toBe("nghien_cuu_01234567_2026-12-20.json");
  });
  it("route chỉ gọi hàm SQL bằng token của người gọi, không dùng khoá máy chủ", () => {
    const s = readFileSync(join(__dirname, "..", "src", "app", "api", "hoc-ky", "[term]", "nghien-cuu", "route.ts"), "utf8");
    expect(s).toContain("layToken");
    expect(s).not.toMatch(/sqlDichVu|DATABASE_URL/);
    expect(s).toContain('"Cache-Control": "no-store"');
  });
});
