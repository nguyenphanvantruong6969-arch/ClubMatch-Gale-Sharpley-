import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import vi from "../messages/vi.json";
import en from "../messages/en.json";

const doc = (f: string) => readFileSync(f, "utf8");

describe("UX1: người mới bị chuyển sang đăng nhập biết vì sao", () => {
  const dangNhap = doc("src/app/[locale]/sign-in/page.tsx");

  it("trang đăng ký trường và trang phụ huynh gửi kèm nơi xuất phát", () => {
    expect(doc("src/app/[locale]/register-school/page.tsx")).toContain('query: { tu: "truong" }');
    expect(doc("src/app/[locale]/parent/page.tsx")).toContain('query: { tu: "phu-huynh" }');
  });

  it("trang đăng nhập nói lý do, quay lại đúng trang, và ẩn liên kết trỏ về chính việc đang làm", () => {
    expect(dangNhap).toContain("t.giu(`tu.${tu}`)");
    expect(dangNhap).toContain("tu ? DICH[tu]");
    expect(dangNhap).toContain('hidden={tu === "truong"}');
    for (const k of ["truong", "phu-huynh"] as const) {
      expect(vi.auth.tu[k]).toBeTruthy();
      expect(en.auth.tu[k]).toBeTruthy();
    }
  });

  it("thanh dính của bản chạy thử ẩn khi chưa cần; ô điểm nói khoảng hợp lệ", () => {
    expect(doc("src/components/demo/DemoClient.tsx")).toContain("data-an={step === 0 || controlsSeen || undefined}");
    expect(vi.demo.edit.scoreRange).toContain("0 đến 10");
    expect(en.demo.edit.scoreRange).toContain("0 to 10");
  });
});
