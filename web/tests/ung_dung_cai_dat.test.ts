import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "../src/app/manifest";
import { MAU_THANH } from "../src/lib/giao_dien/che_do";

const WEB = join(__dirname, "..");
const m = manifest();

/** Kích thước từ khối IHDR của tệp PNG (byte 16-23), không cần thư viện ảnh. */
function kichThuocPng(duong: string): { w: number; h: number; ok: boolean } {
  const b = readFileSync(duong);
  const ok = b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), ok };
}

describe("manifest", () => {
  it("đủ trường để cài được", () => {
    expect(m.name).toBe("ClubMatch");
    expect(m.short_name).toBe("ClubMatch");
    expect(m.start_url).toBe("/");
    expect(m.scope).toBe("/");
    expect(m.display).toBe("standalone");
    expect(m.lang).toBe("vi");
  });
  it("start_url là trang chủ công khai, không phải trang đăng nhập hay cổng", () => {
    expect(m.start_url).not.toMatch(/sign-in|dang-nhap|\/s\/|\/a\/|\/t\//);
  });
  it("màu trùng tokens.css (--c-surface) và viewport.themeColor ở layout", () => {
    const tokens = readFileSync(join(WEB, "src/app/tokens.css"), "utf8");
    expect(tokens).toMatch(/--c-surface:[^\n]*#fff8f6/);
    expect(m.theme_color).toBe("#fff8f6");
    expect(m.background_color).toBe("#fff8f6");
    // PX2-FIX2: màu thanh địa chỉ nay theo chế độ sáng / đêm (cookie), đặt bằng <meta name="theme-color"> ở layout; bản sáng vẫn phải là màu của manifest.
    expect(MAU_THANH.light).toBe(m.theme_color);
    const layout = readFileSync(join(WEB, "src/app/[locale]/layout.tsx"), "utf8");
    expect(layout).toContain('<meta name="theme-color" content={MAU_THANH[cheDo]} />');
  });
});

describe("biểu tượng", () => {
  const ds = m.icons ?? [];
  it("có 192 và 512 loại any, và một 512 loại maskable", () => {
    const co = (kich: string, purpose: string) => ds.some((i) => i.sizes === kich && i.purpose === purpose);
    expect(co("192x192", "any")).toBe(true);
    expect(co("512x512", "any")).toBe(true);
    expect(co("512x512", "maskable")).toBe(true);
  });
  for (const i of ds) {
    it(`${i.src}: tệp PNG có thật, đúng kích thước khai báo`, () => {
      const duong = join(WEB, "public", String(i.src));
      expect(existsSync(duong)).toBe(true);
      const k = kichThuocPng(duong);
      expect(k.ok).toBe(true);
      expect(`${k.w}x${k.h}`).toBe(i.sizes);
      expect(i.type).toBe("image/png");
    });
  }
  it("apple-touch-icon 180x180 (tệp quy ước app/apple-icon.png)", () => {
    const k = kichThuocPng(join(WEB, "src/app/apple-icon.png"));
    expect(k.ok).toBe(true);
    expect([k.w, k.h]).toEqual([180, 180]);
  });
});

// BS5 (2026-12-15, Truong duyệt) thay bảo vệ cũ "không có service worker" (chỉ đúng cho nửa đầu F6/D3): giờ cho phép ĐÚNG MỘT service worker
// tự viết (public/sw.js + sw-quy-tac.js) và ĐÚNG MỘT chỗ đăng ký (DangKyOffline.tsx); không thư viện cache dựng sẵn.
describe("chế độ ngoại tuyến: phạm vi hẹp (BS5)", () => {
  it("chỉ có sw.js và sw-quy-tac.js trong public; không có trong src/app", () => {
    expect(readdirSync(join(WEB, "public")).filter((t) => /^(sw|service-?worker|workbox)/i.test(t)).sort()).toEqual(["sw-quy-tac.js", "sw.js"]);
    expect(readdirSync(join(WEB, "src/app")).filter((t) => /^(sw|service-?worker|workbox)/i.test(t))).toEqual([]);
  });
  it("chỉ DangKyOffline.tsx được đăng ký service worker", () => {
    const quet = (d: string): string[] =>
      readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? quet(join(d, e.name)) : /\.(tsx?|jsx?)$/.test(e.name) ? [join(d, e.name)] : []));
    const dangKy = quet(join(WEB, "src")).filter((f) => /serviceWorker\s*\.\s*register/.test(readFileSync(f, "utf8")));
    expect(dangKy.map((f) => f.split("/").pop())).toEqual(["DangKyOffline.tsx"]);
  });
});
