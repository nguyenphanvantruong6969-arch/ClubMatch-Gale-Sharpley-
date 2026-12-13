import { describe, expect, it } from "vitest";
import { docTrangThai, trangCuaToi } from "../../src/lib/auth/trang_cua_toi";

describe("trangCuaToi (UI1)", () => {
  it("đưa mỗi vai trò về đúng cổng, tiếng Việt không tiền tố, tiếng Anh có /en", () => {
    expect(trangCuaToi("vi", { route: "/s/[org]", org: "thpt-a" })).toBe("/s/thpt-a");
    expect(trangCuaToi("en", { route: "/t/[org]", org: "thpt-a" })).toBe("/en/t/thpt-a");
    expect(trangCuaToi("vi", { route: "/a/[org]", org: "thpt-a" })).toBe("/a/thpt-a");
    expect(trangCuaToi("en", { route: "/super" })).toBe("/en/super");
    expect(trangCuaToi("vi", { route: "/parent" })).toBe("/phu-huynh");
    expect(trangCuaToi("en", { route: "/parent" })).toBe("/en/parent");
  });
  it("chưa thuộc trường nào thì về trang đăng nhập (đúng đường theo ngôn ngữ)", () => {
    expect(trangCuaToi("vi", null)).toBe("/dang-nhap");
    expect(trangCuaToi("en", null)).toBe("/en/sign-in");
  });
});

describe("docTrangThai (UI1)", () => {
  it("chỉ tin đường dẫn trong site", () => {
    expect(docTrangThai({ dangNhap: true, trang: "/s/x" })).toEqual({ dangNhap: true, trang: "/s/x" });
    expect(docTrangThai({ dangNhap: true, trang: "//evil.example" })).toEqual({ dangNhap: false });
    expect(docTrangThai({ dangNhap: true, trang: "https://evil.example" })).toEqual({ dangNhap: false });
    expect(docTrangThai({ dangNhap: false, trang: null })).toEqual({ dangNhap: false });
    expect(docTrangThai({ dangNhap: true, trang: "/\\evil.example" })).toEqual({ dangNhap: false });
    expect(docTrangThai(null)).toEqual({ dangNhap: false });
  });
});
