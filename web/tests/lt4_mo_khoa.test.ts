import { describe, expect, it } from "vitest";
import { chuanHoaLyDoMoKhoa, conHieuLuc } from "@/lib/che_do/mo_khoa";

describe("LT4 mở khoá khẩn", () => {
  it("lý do 10-500 ký tự, không ký tự điều khiển", () => {
    expect(chuanHoaLyDoMoKhoa("  ngắn ")).toBeNull();
    expect(chuanHoaLyDoMoKhoa("x".repeat(501))).toBeNull();
    expect(chuanHoaLyDoMoKhoa("Trường báo lỗi\u0007 xếp")).toBeNull();
    expect(chuanHoaLyDoMoKhoa("  Trường báo xếp sai lớp 10A1  ")).toBe("Trường báo xếp sai lớp 10A1");
  });
  it("còn hiệu lực: chưa đóng và chưa hết giờ", () => {
    const now = Date.parse("2026-12-20T10:00:00Z");
    const k = { id: "x", org_id: "o", ly_do: "l", mo_luc: "2026-12-20T09:30:00Z", het_luc: "2026-12-20T10:30:00Z", dong_luc: null };
    expect(conHieuLuc(k, now)).toBe(true);
    expect(conHieuLuc({ ...k, het_luc: "2026-12-20T09:59:00Z" }, now)).toBe(false);
    expect(conHieuLuc({ ...k, dong_luc: "2026-12-20T09:40:00Z" }, now)).toBe(false);
  });
});
