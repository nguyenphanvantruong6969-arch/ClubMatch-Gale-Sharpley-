import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import vi from "../messages/vi.json";
import en from "../messages/en.json";

describe("trang đăng nhập có lối vào /vao và đăng ký trường", () => {
  const nguon = readFileSync("src/app/[locale]/sign-in/page.tsx", "utf8");
  it("liên kết tới /vao và /register-school khi chưa đăng nhập", () => {
    expect(nguon).toContain('<Link href="/vao">');
    expect(nguon).toMatch(/<Link href="\/register-school">\{t\("dangKyTruong"\)\}<\/Link><\/>\)\}\s*<\/p>\s*<\/>/);
  });
  it("đủ chuỗi hai ngôn ngữ, không xưng hô thân mật", () => {
    for (const k of ["coPhieuMa", "vaoBangMa", "laQuanTri"] as const) {
      expect(vi.auth[k]).toBeTruthy();
      expect(en.auth[k]).toBeTruthy();
    }
    expect(vi.auth.coPhieuMa).not.toMatch(/bạn|thầy cô/i);
  });
});
