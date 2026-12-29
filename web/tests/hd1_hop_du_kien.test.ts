// HD1 (Truong, 2026-12-28: "way too much information that is congested"): hộp dữ kiện và thời gian còn lại tới hạn.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NextIntlClientProvider } from "next-intl";
import { createElement, createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import vi from "../messages/vi.json";
import DemNguoc from "../src/components/dang_ky/DemNguoc";
import TrangThai from "../src/components/ui/TrangThai";
import HopDuKien from "../src/components/ui/HopDuKien";
import { demNguoc } from "../src/lib/hoc_ky/phieu_dang_ky";

const doc = (p: string) => readFileSync(join(process.cwd(), p), "utf-8");
const bay = new Date("2026-12-10T00:00:00Z");
const so = (han: string | null) => { const c = demNguoc(han, bay); return c && [c.ngay, c.gio, c.phut].join(" "); };

describe("HD1: đồng hồ tới hạn", () => {
  it("đếm tới phút, làm tròn lên để về hết đúng lúc cổng đóng", () => {
    expect(so("2026-12-14T23:17:00Z")).toBe("4 23 17");
    expect(so("2026-12-14T23:16:01Z")).toBe("4 23 17");
    expect(so("2026-12-11T00:00:00Z")).toBe("1 0 0");
    expect(so("2026-12-10T23:59:30Z")).toBe("1 0 0");
    expect(so("2026-12-10T05:07:00Z")).toBe("0 5 7");
    expect(so("2026-12-10T00:00:01Z")).toBe("0 0 1");
  });
  it("hết hạn, không có hạn hay hạn hỏng thì không hiện", () => {
    for (const x of ["2026-12-10T00:00:00Z", "2026-12-09T00:00:00Z", "hỏng", null]) expect(so(x)).toBeNull();
  });
  it("một dòng: thời gian còn lại theo đơn vị lớn nhất (NH3 thay ba ô, Truong duyệt 2026-12-29)", () => {
    const ve = (han: string) => renderToStaticMarkup(h(NextIntlClientProvider, { locale: "vi", messages: vi as never, timeZone: "UTC", children: h(DemNguoc, { han, bayDau: bay.getTime(), children: null }) }));
    for (const [han, chu] of [["2026-12-14T03:07:00Z", "Còn 4 ngày."], ["2026-12-10T05:07:00Z", "Còn 5 giờ."], ["2026-12-10T00:07:00Z", "Còn 7 phút."]]) {
      const ra = ve(han);
      expect(ra).toContain(chu);
      expect(ra).not.toMatch(/dem-so|cs-ra|cs-vao/);
    }
  });
  it("giờ máy chủ; không đỏ, không chuyển động", () => {
    const s = doc("src/components/dang_ky/DemNguoc.tsx"), css = doc("src/app/globals.css");
    expect(s).toMatch(/useState\(bayDau\)/);
    expect(s).toMatch(/bayDau - Date\.now\(\)/);
    const khoi = [...css.matchAll(/\.dem-[^{]*\{([^}]*)\}/g)];
    expect(khoi.length).toBeGreaterThan(0);
    for (const [, k] of khoi) expect(k).not.toMatch(/animation|transition|danger|--action/);
  });
});

describe("HD1: hộp dữ kiện", () => {
  it("mỗi cụm một danh sách nhãn và giá trị; ô thiếu giữ chỗ và không đọc lên", () => {
    const h = renderToStaticMarkup(createElement(HopDuKien, { nhom: [[{ nhan: "Buổi", gia: "Thứ Ba" }, null], [{ nhan: "Email", gia: "a@b.vn", ca: true }]] }));
    expect(h.match(/<dl>/g)).toHaveLength(2);
    expect(h).toContain("<dt>Buổi</dt><dd>Thứ Ba</dd>");
    expect(h).toContain('<div class="dk-trong" aria-hidden="true"></div>');
    expect(h).toContain('class="dk-ca"');
  });
  it("đơn trường: đủ dữ kiện, ô nhập có nhãn thấy được", () => {
    const s = doc("src/components/truong/DonDangKyPa.tsx");
    for (const k of ["tinh", "so_hoc_sinh", "nguoi_nop.ten", "nguoi_nop.email", "chuc_vu", "email_xac_minh", "created_at", "ghi_chu"]) expect(s).toContain(`d.${k.startsWith("email") ? `nguoi_nop.${k}` : k}`);
    expect(s).not.toContain("visually-hidden");
  });
});

describe("HD1: dòng trạng thái còn thiếu (Truong, 2026-12-28)", () => {
  it("khung đỏ có dấu chấm than và chữ; hình bị trình đọc màn hình bỏ qua", () => {
    const ra = renderToStaticMarkup(TrangThai({ kieu: "canh", children: "Phiếu chưa được nộp." }));
    expect(ra).toMatch(/<svg[^>]*aria-hidden="true"/);
    expect(ra).toContain("<span>Phiếu chưa được nộp.</span>");
    expect(doc("src/app/globals.css")).toMatch(/\.notice-canh \{ background: var\(--danger-wash\); border-color: var\(--danger\); color: var\(--danger\); \}/);
  });
  it("phiếu chưa nộp, thay đổi chưa nộp, email chưa xác minh và thử thách quá hạn đều dùng khung này", () => {
    for (const [p, khoa] of [["dang_ky/DangKyForm", "chuaNop"], ["dang_ky/DangKyForm", "chuaNopLai"], ["truong/DonDangKyPa", "pa.emailChuaXacMinh"], ["viec_can_lam/ViecCanLam", "quaHan"]]) {
      expect(doc(`src/components/${p}.tsx`), khoa).toMatch(new RegExp(`<TrangThai kieu="canh">\\{tx?\\.giu\\("${khoa.replace(".", "\\.")}"`));
    }
  });
  it("cùng khổ với hộp đồng hồ: hết bề ngang, cùng góc, cùng bóng, chữ cùng cỡ với giờ đóng", () => {
    const css = doc("src/app/globals.css");
    expect(css).toMatch(/\.tt-gon, \.reg-tt > \.notice \{ max-inline-size: none;[^}]*border-radius: var\(--r-sm\); box-shadow: var\(--shadow-hop\); \}/);
    expect(css).toMatch(/\.tt-gon \{ font-size: var\(--fs-figure\)/);
  });
});
