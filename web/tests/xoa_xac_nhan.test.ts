import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import XoaCoXacNhan from "../src/components/hoc_ky/XoaCoXacNhan";
import { cauHoiXoaBuoi } from "../src/lib/hoc_ky/xoa_buoi";
import en from "../messages/en.json";
import vi from "../messages/vi.json";

const nhan = { xoa: "Xóa", xacNhan: "Xóa hẳn", huy: "Thôi", cauHoi: "Xóa buổi Thứ Hai?" };
async function hanhDong() {}

describe("UI8: deleting a session asks first", () => {
  it("first render is a plain button that submits nothing", () => {
    const h = renderToStaticMarkup(createElement(XoaCoXacNhan, { action: hanhDong, an: { id: "x" }, nhan }));
    expect(h).toContain("Xóa");
    expect(h).not.toContain('type="submit"');
    expect(h).not.toContain("Xóa hẳn");
    expect(h).toContain('aria-expanded="false"');
  });
  it("the question names the clubs that go with the session", () => {
    const t = vi.hocKy.chiTiet;
    expect(cauHoiXoaBuoi(t, "Thứ Hai", 0)).toContain("Thứ Hai");
    expect(cauHoiXoaBuoi(t, "Thứ Hai", 3)).toContain("3");
    expect(cauHoiXoaBuoi(t, "Thứ Hai", 0)).not.toBe(cauHoiXoaBuoi(t, "Thứ Hai", 3));
    expect(cauHoiXoaBuoi(en.hocKy.chiTiet, "Monday", 2)).toMatch(/2 clubs/);
  });
});
