// HD1 (Truong, 2026-12-28: "way too much information that is congested"): hộp dữ kiện và thời gian còn lại tới hạn.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import HopDuKien from "../src/components/ui/HopDuKien";
import { demNguoc } from "../src/lib/hoc_ky/phieu_dang_ky";

const doc = (p: string) => readFileSync(join(process.cwd(), p), "utf-8");
const bay = new Date("2026-12-10T00:00:00Z");
const so = (han: string | null) => demNguoc(han, bay)?.map((x) => `${x.so} ${x.donVi}`).join(" ") ?? null;

describe("HD1: thời gian còn lại", () => {
  it("hai đơn vị lớn nhất, đổi sang giờ và phút ở ngày cuối", () => {
    expect(so("2026-12-14T23:59:00Z")).toBe("4 ngay 23 gio");
    expect(so("2026-12-11T00:00:00Z")).toBe("1 ngay 0 gio");
    expect(so("2026-12-10T23:59:59Z")).toBe("23 gio 59 phut");
    expect(so("2026-12-10T01:00:00Z")).toBe("1 gio 0 phut");
    expect(so("2026-12-10T00:59:59Z")).toBe("59 phut");
    expect(so("2026-12-10T00:00:30Z")).toBe("1 phut");
  });
  it("hết hạn, không có hạn hay hạn hỏng thì không hiện", () => {
    for (const x of ["2026-12-10T00:00:00Z", "2026-12-09T00:00:00Z", "hỏng", null]) expect(so(x)).toBeNull();
  });
  it("dùng giờ máy chủ, không đếm giây, không hoạt ảnh, không đỏ", () => {
    const s = doc("src/components/dang_ky/DemNguoc.tsx"), css = doc("src/app/globals.css");
    expect(s).toMatch(/useState\(bayDau\)/);
    expect(s).toMatch(/bayDau - Date\.now\(\)/);
    for (const [, khoi] of css.matchAll(/\.dem-[^{]*\{([^}]*)\}/g)) expect(khoi).not.toMatch(/animation|transition|danger|--action/);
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
