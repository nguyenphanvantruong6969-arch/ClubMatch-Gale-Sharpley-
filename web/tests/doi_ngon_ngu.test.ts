import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import vi from "../messages/vi.json";
import en from "../messages/en.json";

// UI13–UI15 (Truong, 2026-12-15): đổi VI/EN không làm xê dịch giao diện; phiếu bốc thăm bớt màu;
// thanh điều khiển chạy thử không cắt câu.
const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
const boChuThich = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const quyTac = (css: string, chon: string) => {
  const i = css.indexOf(`${chon} {`);
  return i < 0 ? "" : css.slice(i, css.indexOf("}", i));
};

describe("UI13: thanh điều hướng giữ nguyên bề rộng khi đổi ngôn ngữ", () => {
  it("ChuCoDinh giữ chỗ bằng nhãn của mọi ngôn ngữ, nhãn ẩn không được đọc", () => {
    const src = doc("src/components/ChuCoDinh.tsx");
    expect(src).toContain("navMoiNgonNgu");
    expect(src).toMatch(/aria-hidden/);
    const css = boChuThich(doc("src/app/motion.css"));
    expect(css).toMatch(/\.chu-co-dinh\s*\{[^}]*inline-grid/);
    expect(css).toMatch(/\.chu-bong\s*\{[^}]*visibility:\s*hidden/);
  });

  it("layout nạp nhãn nav của mọi ngôn ngữ", () => {
    expect(doc("src/app/[locale]/layout.tsx")).toMatch(/navMoiNgonNgu/);
  });

  it("mọi nhãn nav có ở cả hai ngôn ngữ", () => {
    expect(Object.keys(vi.nav).sort()).toEqual(Object.keys(en.nav).sort());
  });

  it("đổi ngôn ngữ giữ vị trí cuộn và không chạy lại hiệu ứng vào trang", () => {
    const src = doc("src/components/LocaleSwitch.tsx");
    expect(src).toMatch(/scroll=\{false\}/);
    expect(src).toMatch(/giuYen/);
    expect(boChuThich(doc("src/app/motion.css"))).toMatch(/html\[data-giu-yen\][^{]*\{\s*animation:\s*none/);
  });
});

describe("PX23: đổi ngôn ngữ mượt", () => {
  const src = doc("src/components/LocaleSwitch.tsx");
  it("cờ giữ yên chỉ gỡ khi sang trang khác, không gỡ theo giờ (gỡ theo giờ làm mọi hiệu ứng chạy lại)", () => {
    expect(src).not.toMatch(/setTimeout\([^\n]*giuYen/);
    expect(src).toMatch(/delete document\.documentElement\.dataset\.giuYen; \}, \[pathname\]/);
  });
  it("hai ngôn ngữ chuyển mờ dần; có hạn chờ, có đường lui, mở thẻ mới vẫn như liên kết thường", () => {
    expect(src).toContain("document.startViewTransition(");
    expect(src).toContain("setTimeout(xong, CHO_TRANG_MOI)");
    expect(src).toContain("prefers-reduced-motion: reduce");
    expect(src).toContain("e.ctrlKey");
  });
  it("tải sẵn trang ngôn ngữ kia khi chuột tới gần hoặc chạm, chờ tối đa 0,4 giây", () => {
    expect(src).toContain("prefetch={san && l !== current}");
    expect(src).toContain("onPointerEnter={taiSan} onTouchStart={taiSan} onFocus={taiSan}");
    expect(Number(src.match(/CHO_TRANG_MOI = (\d+)/)![1])).toBeLessThanOrEqual(400);
  });
  it("trả lại vị trí cuộn ngay, không cuộn mượt (cuộn mượt bị ngắt giữa chừng làm trang nhảy)", () => {
    expect(src).toContain('behavior: "instant"');
  });
});

describe("UI14: phiếu bốc thăm", () => {
  const css = boChuThich(doc("src/app/globals.css"));
  it("thân phiếu không tô vàng; vàng chỉ còn ở một chấm nhỏ", () => {
    expect(quyTac(css, ".stub")).not.toMatch(/--draw/);
    expect(quyTac(css, ".stub-num")).not.toMatch(/--draw/);
    expect(quyTac(css, ".stub::before")).toMatch(/--draw/);
  });
});

describe("UI15: thanh điều khiển chạy thử trên điện thoại", () => {
  const css = boChuThich(doc("src/app/globals.css"));
  it("câu trạng thái được xuống dòng, không bị cắt bằng dấu ba chấm", () => {
    const r = quyTac(css, ".demo-dock-now");
    expect(r).not.toMatch(/ellipsis|nowrap/);
    expect(r).toMatch(/min-block-size/);
  });
});
