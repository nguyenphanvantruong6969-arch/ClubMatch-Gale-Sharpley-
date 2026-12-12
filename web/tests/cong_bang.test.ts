import { describe, expect, it } from "vitest";
import { lanTuUrl, nvSau, tiLe } from "@/lib/phan_bo/cong_bang";
import { UUID } from "@/lib/portal/dieu_huong";

describe("D1 bảng công bằng", () => {
  it("tỉ lệ làm tròn một chữ số, tổng 0 cho 0", () => {
    expect(tiLe(1, 3)).toBe(33.3);
    expect(tiLe(2, 3)).toBe(66.7);
    expect(tiLe(5, 5)).toBe(100);
    expect(tiLe(3, 0)).toBe(0);
    expect(tiLe(Number.NaN, 4)).toBe(0);
  });

  it("nguyện vọng 2 trở xuống là có nguyện vọng trừ nguyện vọng 1, không âm", () => {
    expect(nvSau({ co_nv: 10, nv1: 7 })).toBe(3);
    expect(nvSau({ co_nv: 1, nv1: 2 })).toBe(0);
  });

  it("chỉ nhận uuid trên URL, còn lại xem lần đã chọn", () => {
    const id = "6f1c2a7e-3b4d-4c5e-8f9a-0b1c2d3e4f5a";
    expect(lanTuUrl(id, UUID)).toBe(id);
    expect(lanTuUrl([id, "x"], UUID)).toBe(id);
    expect(lanTuUrl("1;drop", UUID)).toBeNull();
    expect(lanTuUrl(undefined, UUID)).toBeNull();
  });
});
