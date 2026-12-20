import { describe, expect, it } from "vitest";
import { gomDanhSach, TOI_DA_NGUYEN_VONG_VONG2 } from "../src/lib/phan_bo/vong2";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;

describe("BS2 gomDanhSach", () => {
  it("bỏ ô trống, giữ thứ tự", () => {
    expect(gomDanhSach(["", id(2), " ", id(1)], UUID)).toEqual([id(2), id(1)]);
  });
  it("không gộp trùng (SQL từ chối)", () => {
    expect(gomDanhSach([id(1), id(1)], UUID)).toEqual([id(1), id(1)]);
  });
  it("quá số tối đa hoặc sai dạng thì null", () => {
    expect(gomDanhSach(Array.from({ length: TOI_DA_NGUYEN_VONG_VONG2 + 1 }, (_, i) => id(i + 1)), UUID)).toBeNull();
    expect(gomDanhSach(["abc"], UUID)).toBeNull();
  });
  it("danh sách rỗng hợp lệ (xoá danh sách)", () => {
    expect(gomDanhSach(["", ""], UUID)).toEqual([]);
  });
});
