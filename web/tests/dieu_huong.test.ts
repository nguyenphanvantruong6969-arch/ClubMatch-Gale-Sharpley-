import { describe, expect, it } from "vitest";
import { docFlash, hrefCong, SLUG, UUID, urlVoiFlash } from "../src/lib/portal/dieu_huong";

describe("hrefCong", () => {
  it("tiếng Việt không tiền tố, tiếng Anh có /en", () => {
    expect(hrefCong("vi", "/a/x/hoc-ky")).toBe("/a/x/hoc-ky");
    expect(hrefCong("en", "/a/x/hoc-ky")).toBe("/en/a/x/hoc-ky");
  });
});

describe("flash qua URL", () => {
  it("vòng đi vòng lại: ok và lỗi", () => {
    const u = urlVoiFlash("/a/x/hoc-ky", { ok: "ketQuaSaoChep", params: { days: 2, clubs: 6 } });
    const sp = Object.fromEntries(new URL(u, "http://h").searchParams);
    expect(docFlash(sp)).toEqual({ ok: "ketQuaSaoChep", params: { days: 2, clubs: 6 } });
    const v = urlVoiFlash("/x", { loi: { code: "ngay_thieu_suc_chua", params: { ngay: "T2", can: 100 } } });
    expect(docFlash(Object.fromEntries(new URL(v, "http://h").searchParams))).toEqual({ loi: { code: "ngay_thieu_suc_chua", params: { ngay: "T2", can: 100 } } });
  });
  it("khóa lạ, mã lỗi sai dạng, tham số độc hại đều bị bỏ", () => {
    expect(docFlash({ ok: "xoaHet" })).toBeNull();
    expect(docFlash({ loi: "<img onerror=1>" })).toBeNull();
    expect(docFlash({ loi: "khong_du_quyen", p: '{"__proto__":{"x":1},"a b":"x","ok":{"y":1},"ngay":"T2"}' })).toEqual({ loi: { code: "khong_du_quyen", params: { ngay: "T2" } } });
    expect(docFlash({ loi: "khong_du_quyen", p: "không phải json" })).toEqual({ loi: { code: "khong_du_quyen", params: {} } });
    expect(docFlash({})).toBeNull();
  });
});

describe("mẫu kiểm tra", () => {
  it("slug và uuid", () => {
    expect(SLUG.test("truong-a")).toBe(true);
    expect(SLUG.test("../etc")).toBe(false);
    expect(UUID.test("00000000-0000-0000-0000-00000000a001")).toBe(true);
    expect(UUID.test("1; drop")).toBe(false);
  });
});
