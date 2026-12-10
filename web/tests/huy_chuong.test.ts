import { describe, expect, it } from "vitest";
import {
  MEDAL_POINTS,
  danhSachCachDat,
  doiThuTu,
  hoanDoi,
  macDinh,
  nhacVangTuyenChon,
  type Loai,
  type TrangThaiNgay,
} from "../src/lib/hoc_ky/huy_chuong";

const loai = (m: Record<string, Loai>) => (id: string) => m[id] ?? "LIMITED";
const chuoi = (t: TrangThaiNgay) => JSON.stringify(Object.entries(t.huyChuong).sort());

describe("huy chương mặc định (FA_DAA_VISION §6.1)", () => {
  it("vàng/bạc/đồng cho 3 CLB không Tự do đứng đầu", () => {
    const t = macDinh(["A", "B", "C", "D"], loai({}));
    expect(t.huyChuong).toEqual({ A: "GOLD", B: "SILVER", C: "BRONZE" });
    expect(t.laMacDinh).toBe(true);
  });

  it("bỏ qua CLB Tự do", () => {
    const t = macDinh(["F", "A", "B"], loai({ F: "FREE" }));
    expect(t.huyChuong).toEqual({ A: "GOLD", B: "SILVER" });
  });

  it("ít hơn 3 CLB không Tự do thì huy chương thừa để trống", () => {
    expect(macDinh(["A"], loai({})).huyChuong).toEqual({ A: "GOLD" });
    expect(macDinh(["F"], loai({ F: "FREE" })).huyChuong).toEqual({});
  });

  it("điểm 60/30/10", () => {
    expect(MEDAL_POINTS).toEqual({ GOLD: 60, SILVER: 30, BRONZE: 10 });
  });
});

describe("hoán đổi", () => {
  it("đổi chỗ hai CLB đều có huy chương, sau đó không còn mặc định", () => {
    const t = hoanDoi(macDinh(["A", "B", "C"], loai({})), "A", "C", loai({}));
    expect(t.ok).toBe(true);
    expect(t.trangThai.huyChuong).toEqual({ A: "BRONZE", B: "SILVER", C: "GOLD" });
    expect(t.trangThai.laMacDinh).toBe(false);
  });

  it("chuyển huy chương sang CLB chưa có huy chương", () => {
    const r = hoanDoi(macDinh(["A", "B", "C", "D"], loai({})), "A", "D", loai({}));
    expect(r.trangThai.huyChuong).toEqual({ D: "GOLD", B: "SILVER", C: "BRONZE" });
  });

  it("đổi hai CLB đều chưa có huy chương: không đổi gì và vẫn còn mặc định", () => {
    const t = macDinh(["A", "B", "C", "D", "E"], loai({}));
    const r = hoanDoi(t, "D", "E", loai({}));
    expect(r.ok).toBe(true);
    expect(r.trangThai).toEqual(t);
    expect(r.trangThai.laMacDinh).toBe(true);
  });

  it("không đặt huy chương vào CLB Tự do hay CLB ngoài danh sách", () => {
    const t = macDinh(["A", "B", "F"], loai({ F: "FREE" }));
    expect(hoanDoi(t, "A", "F", loai({ F: "FREE" })).ok).toBe(false);
    expect(hoanDoi(t, "A", "Z", loai({ F: "FREE" })).ok).toBe(false);
  });

  it("mỗi CLB tối đa một huy chương, mỗi huy chương không dùng hai lần", () => {
    let t = macDinh(["A", "B", "C", "D"], loai({}));
    for (const [x, y] of [["A", "D"], ["B", "C"], ["D", "B"], ["A", "C"]]) t = hoanDoi(t, x, y, loai({})).trangThai;
    const dung = Object.values(t.huyChuong);
    expect(new Set(dung).size).toBe(dung.length);
    expect(dung.length).toBe(3);
  });
});

describe("đủ 6 cách đặt với 3 CLB (phản chiếu tests/test_fa_m3_huy_chuong_b.py)", () => {
  it("liệt kê đúng 6 cách đặt cho 3 CLB và 24 cho 4 CLB", () => {
    expect(danhSachCachDat(["A", "B", "C"]).length).toBe(6);
    expect(danhSachCachDat(["A", "B", "C", "D"]).length).toBe(24);
  });

  it("học sinh chạm tới MỌI cách đặt bằng các lần hoán đổi", () => {
    for (const ds of [["A", "B", "C"], ["A", "B", "C", "D"]]) {
      const can = new Set(danhSachCachDat(ds).map((p) => JSON.stringify(Object.entries(p).sort())));
      const thay = new Set<string>();
      const hang = [macDinh(ds, loai({}))];
      thay.add(chuoi(hang[0]));
      while (hang.length) {
        const t = hang.pop()!;
        for (const a of ds) {
          for (const b of ds) {
            if (a === b) continue;
            const r = hoanDoi(t, a, b, loai({}));
            if (r.ok && !thay.has(chuoi(r.trangThai))) {
              thay.add(chuoi(r.trangThai));
              hang.push(r.trangThai);
            }
          }
        }
      }
      expect(thay).toEqual(can);
    }
  });
});

describe("đổi thứ tự nguyện vọng", () => {
  it("còn mặc định thì huy chương tự cập nhật theo thứ tự mới", () => {
    const t = doiThuTu(macDinh(["A", "B", "C", "D"], loai({})), ["D", "C", "B", "A"], loai({}));
    expect(t.trangThai.huyChuong).toEqual({ D: "GOLD", C: "SILVER", B: "BRONZE" });
    expect(t.trangThai.laMacDinh).toBe(true);
    expect(t.nhac).toBe(false);
  });

  it("đã chỉnh tay thì giữ nguyên huy chương và nhắc nhẹ", () => {
    const sua = hoanDoi(macDinh(["A", "B", "C"], loai({})), "A", "C", loai({})).trangThai;
    const t = doiThuTu(sua, ["C", "B", "A"], loai({}));
    expect(t.trangThai.huyChuong).toEqual({ A: "BRONZE", B: "SILVER", C: "GOLD" });
    expect(t.trangThai.laMacDinh).toBe(false);
    expect(t.nhac).toBe(true);
  });

  it("đã chỉnh tay mà bỏ một CLB có huy chương thì huy chương đó trống, không dồn", () => {
    const sua = hoanDoi(macDinh(["A", "B", "C", "D"], loai({})), "A", "C", loai({})).trangThai;
    const t = doiThuTu(sua, ["A", "B", "D"], loai({}));
    expect(t.trangThai.huyChuong).toEqual({ A: "BRONZE", B: "SILVER" });
  });

  it("thứ tự không đổi thì không nhắc", () => {
    const sua = hoanDoi(macDinh(["A", "B", "C"], loai({})), "A", "C", loai({})).trangThai;
    expect(doiThuTu(sua, ["A", "B", "C"], loai({})).nhac).toBe(false);
  });
});

describe("nhắc khi đặt vàng vào CLB Tuyển chọn", () => {
  it("chỉ khi vàng đang ở CLB Tuyển chọn", () => {
    const l2 = loai({ S: "SELECTIVE" });
    expect(nhacVangTuyenChon(macDinh(["S", "A", "B"], l2), l2)).toBe(true);
    expect(nhacVangTuyenChon(macDinh(["A", "S", "B"], l2), l2)).toBe(false);
  });
});
