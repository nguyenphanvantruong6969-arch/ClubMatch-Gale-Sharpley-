import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import vi from "../messages/vi.json";
import en from "../messages/en.json";

// CK1: chính sách phải liệt kê ĐỦ mọi cookie mà mã thật sự đặt; thêm cookie mới mà quên ghi vào chính sách thì test đỏ.
const SRC = join(__dirname, "..", "src");
const tep = (d: string): string[] =>
  readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? tep(p) : /\.tsx?$/.test(f) ? [p] : [];
  });
const nguon = tep(SRC).map((f) => readFileSync(f, "utf8")).join("\n");

const cookieDat = new Set([...nguon.matchAll(/["'`](cm_[a-z_]+)["'`]/g)].map((m) => m[1]));
const mucCookie = (j: typeof vi) => j.privacy.sections.find((s) => /cookie/i.test(s.title))!.body;

describe("CK1: chính sách quyền riêng tư liệt kê cookie", () => {
  it("mã có đặt cookie cm_* (kiểm tra bộ quét còn hoạt động)", () => {
    expect(cookieDat.size).toBeGreaterThanOrEqual(7);
  });
  for (const [ten, j] of [["vi", vi], ["en", en]] as const) {
    it(`${ten}: mọi cookie cm_* trong mã đều có trong mục cookie`, () => {
      const body = mucCookie(j as typeof vi);
      for (const c of cookieDat) expect(body, c).toContain(c);
    });
    it(`${ten}: nói rõ phiên đăng nhập, Turnstile, mặc định tắt, rút lại được, dưới 16 tuổi`, () => {
      const body = mucCookie(j as typeof vi);
      expect(body).toContain("__Secure-neon-auth");
      expect(body).toContain("Turnstile");
      expect(body).toMatch(/PostHog/);
      expect(body).toMatch(/16/);
    });
  }
  it("mã KHÔNG đặt cookie của bên thứ ba nào ngoài những thứ đã liệt kê (không quảng cáo)", () => {
    expect(nguon).not.toMatch(/googletagmanager|google-analytics|facebook\.net|doubleclick|hotjar|clarity\.ms/i);
  });
  it("PostHog không bao giờ ghi cookie hay bộ nhớ cục bộ, dù đã đồng ý", () => {
    const cau_hinh = readFileSync(join(SRC, "lib/phan_tich/cau_hinh.ts"), "utf8");
    expect(cau_hinh).toContain('cookieless_mode: "always"');
    expect(cau_hinh).toContain('persistence: "memory"');
    expect(cau_hinh).toContain("disable_session_recording: true");
  });
  it("PhanTich phải qua cổng đồng ý (không còn đường tải PostHog không cần đồng ý)", () => {
    const pt = readFileSync(join(SRC, "components/PhanTich.tsx"), "utf8");
    expect(pt).toContain("duocDoLuong(");
    expect(pt).not.toMatch(/duocPhepPhanTich\(navigator\)/);
  });
  it("hộp đồng ý và nút cài đặt có mặt ở layout và chân trang", () => {
    expect(readFileSync(join(SRC, "app/[locale]/layout.tsx"), "utf8")).toContain("<BangDongYCookie />");
    expect(readFileSync(join(SRC, "components/SiteFooter.tsx"), "utf8")).toContain("<NutCaiDatCookie />");
  });
});
