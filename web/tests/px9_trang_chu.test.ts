import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import vi from "../messages/vi.json";
import en from "../messages/en.json";

// PX9 (Truong, 2026-12-22): trang đầu có nút đăng nhập và lợi ích rõ; trang đăng nhập nằm giữa; bớt "vẻ AI".
const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
const css = doc("src/app/globals.css").replace(/\/\*[\s\S]*?\*\//g, "");
const trang = doc("src/app/[locale]/page.tsx");

describe("PX9: lối đăng nhập rõ ràng", () => {
  it("phần mở đầu có nút đăng nhập, bản chạy thử, vào bằng mã và đăng ký trường", () => {
    const hero = trang.slice(trang.indexOf('className="hero"'), trang.indexOf("<XemTruocSanPham"));
    expect(hero).toContain('<TaiKhoanNav kieu="hero" />');
    for (const h of ["/demo", "/vao", "/register-school"]) expect(hero).toContain(`href="${h}"`);
  });
  it("nút tài khoản ở đầu trang hiện ở mọi bề rộng; sáng / đêm và ngôn ngữ vẫn có trong menu màn hẹp", () => {
    expect(css).toMatch(/\.account-nav \{ display: flex;/);
    const menu = doc("src/components/MenuPopover.tsx");
    expect(menu).toContain("<ChuyenCheDo />");
    expect(menu).toContain("<LocaleSwitch />");
  });
});

describe("PX9: trang có một biểu mẫu ngắn nằm giữa màn hình", () => {
  it("auth-page là cột hẹp, và .wrap căn giữa cột đó", () => {
    expect(css).toMatch(/\.auth-page \{[^}]*max-width: calc\(26rem/);
    expect(css).toMatch(/\.wrap \{[^}]*margin-inline: auto/);
  });
  it.each(["sign-in", "vao", "join", "sign-out", "consent"])("/%s dùng auth-page", (p) => {
    expect(doc(`src/app/[locale]/${p}/page.tsx`)).toMatch(/className="wrap page auth-page/);
  });
});

describe("PX9: bớt vẻ AI", () => {
  it("trang chủ không có nhãn nhỏ phía trên tiêu đề, không có mảng nền màu thương hiệu", () => {
    expect(trang).not.toMatch(/eyebrow|className="band/);
    expect(css).not.toMatch(/background: var\(--brand\)/);
  });
  it("hình minh hoạ là màn hình sản phẩm và luôn ghi là dữ liệu mẫu", () => {
    const xem = doc("src/components/trang/XemTruocSanPham.tsx");
    expect(xem).toContain("<ResultBlock />");
    expect(vi.sample.label).toMatch(/Dữ liệu mẫu/);
    expect(en.sample.label).toMatch(/Sample data/);
  });
  it("lời trang chủ không dùng gạch dài và không nêu số liệu", () => {
    for (const h of [vi.home, en.home]) expect(JSON.stringify(h).replace(/"p\d"/g, "")).not.toMatch(/—|\d/);
  });
});
