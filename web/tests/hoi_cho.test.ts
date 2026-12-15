import { describe, expect, it } from "vitest";
import { BOI_TOI_DA, khoangHoiTiep, phanLoaiTraLoi } from "@/lib/dang_ky/hoi_cho";

describe("UI11: hỏi bộ đếm chỗ rải đều và lùi dần", () => {
  it("không lỗi: không bao giờ nhanh hơn chu kỳ, chậm thêm tối đa 40 %", () => {
    expect(khoangHoiTiep(15_000, 0, 0)).toBe(15_000);
    expect(khoangHoiTiep(15_000, 0, 0.5)).toBe(18_000);
    expect(khoangHoiTiep(15_000, 0, 0.9999)).toBeLessThanOrEqual(21_000);
    for (let i = 0; i < 100; i++) expect(khoangHoiTiep(15_000, 0, i / 100)).toBeGreaterThanOrEqual(15_000);
  });

  it("lỗi liên tiếp: gấp đôi mỗi lần, kẹp ở 8 lần", () => {
    expect([1, 2, 3, 4, 10].map((n) => khoangHoiTiep(1000, n, 0))).toEqual([2000, 4000, 8000, 8000, 8000]);
    expect(BOI_TOI_DA).toBe(8);
  });

  it("800 máy cùng mở: yêu cầu trải ra, không giây nào quá 1/5 số máy", () => {
    // Mô phỏng (giả định: ngauNhien phân bố đều). Không dùng Math.random để test tất định.
    const dem = new Map<number, number>();
    for (let i = 0; i < 800; i++) {
      const giay = Math.floor(khoangHoiTiep(15_000, 0, (i * 0.618034) % 1) / 1000);
      dem.set(giay, (dem.get(giay) ?? 0) + 1);
    }
    expect(Math.max(...dem.values())).toBeLessThan(800 / 5);
  });

  it("giá trị lạ không làm hỏng khoảng chờ", () => {
    expect(khoangHoiTiep(1000, -3, 2)).toBe(1400);
    expect(khoangHoiTiep(1000, Number.NaN, 0)).toBe(1000);
    expect(khoangHoiTiep(1000, 0, Number.NaN)).toBe(1200);
  });

  it("phân loại phản hồi", () => {
    expect(phanLoaiTraLoi(200)).toBe("ok");
    expect(phanLoaiTraLoi(null)).toBe("tam");
    expect(phanLoaiTraLoi(429)).toBe("tam");
    expect(phanLoaiTraLoi(503)).toBe("tam");
    expect(phanLoaiTraLoi(401)).toBe("dung");
    expect(phanLoaiTraLoi(400)).toBe("dung");
  });
});
