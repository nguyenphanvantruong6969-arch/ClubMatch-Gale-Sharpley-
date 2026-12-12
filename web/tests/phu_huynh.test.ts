import { describe, expect, it } from "vitest";
import { BANG_KY_TU, chuanHoaMaPhuHuynh, hienMa, trangThaiBuoi } from "../src/lib/phu_huynh/du_lieu";

describe("D5 mã phụ huynh", () => {
  it("bảng ký tự bỏ chữ dễ nhầm (I, O, 0, 1) và có đúng 32 ký tự", () => {
    expect(BANG_KY_TU).toHaveLength(32);
    expect(new Set(BANG_KY_TU).size).toBe(32);
    for (const c of "IO01") expect(BANG_KY_TU.includes(c)).toBe(false);
  });
  it("chuẩn hoá mã gõ tay: bỏ khoảng trắng, gạch, viết hoa", () => {
    expect(chuanHoaMaPhuHuynh(" abcd-efgh ")).toBe("ABCDEFGH");
    expect(chuanHoaMaPhuHuynh("ab cd ef gh")).toBe("ABCDEFGH");
    expect(chuanHoaMaPhuHuynh("ABCDEFG")).toBeNull();
    expect(chuanHoaMaPhuHuynh("ABCDEFGI")).toBeNull();
    expect(chuanHoaMaPhuHuynh("ABCDEFG0")).toBeNull();
    expect(chuanHoaMaPhuHuynh("")).toBeNull();
  });
  it("hiện mã thành hai cụm", () => {
    expect(hienMa("ABCDEFGH")).toBe("ABCD-EFGH");
    expect(hienMa("ABC")).toBe("ABC");
  });
  it("nhãn buổi: nguyện vọng, CLB Tự do, chưa có chỗ", () => {
    expect(trangThaiBuoi({ club_name: "Bóng đá", rank: 2 })).toEqual({ loai: "nv", nv: 2 });
    expect(trangThaiBuoi({ club_name: "Tự do", rank: null })).toEqual({ loai: "tuDo" });
    expect(trangThaiBuoi({ club_name: null, rank: null })).toEqual({ loai: "chuaCo" });
  });
});
