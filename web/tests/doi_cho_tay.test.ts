import { describe, expect, it } from "vitest";
import { choConLai, chuanHoa, clbCuaBuoi, lyDoHopLe, moDoiTay, timHocSinh, type HsDoi } from "@/lib/phan_bo/doi_cho_tay";

const hs = (ten: string, ma: string, lop: string): HsDoi => ({ membership_id: ma, ten, ma, lop, cho: {} });

describe("NF1 đổi chỗ bằng tay", () => {
  it("tìm học sinh không phân biệt dấu, theo tên, mã, lớp; truy vấn rỗng không trả ai", () => {
    const ds = [hs("Nguyễn Văn Đức", "HS01", "10A1"), hs("Trần Thị Mai", "HS02", "10A2"), hs("Lê Đức Anh", "HS03", "11B1")];
    expect(timHocSinh(ds, "nguyen").map((h) => h.ma)).toEqual(["HS01"]);
    expect(timHocSinh(ds, "duc").map((h) => h.ma)).toEqual(["HS01", "HS03"]);
    expect(timHocSinh(ds, "duc 11b").map((h) => h.ma)).toEqual(["HS03"]);
    expect(timHocSinh(ds, "hs02").map((h) => h.ma)).toEqual(["HS02"]);
    expect(timHocSinh(ds, "   ")).toEqual([]);
    expect(timHocSinh(ds, "a", 2)).toHaveLength(2);
    expect(chuanHoa("ĐỨC")).toBe("duc");
  });

  it("chỗ còn lại trừ người giữ và lời mời mở; CLB tự do không giới hạn", () => {
    expect(choConLai({ type: "LIMITED", capacity: 5, dang_giu: 3, moi_mo: 1 })).toBe(1);
    expect(choConLai({ type: "LIMITED", capacity: 2, dang_giu: 3, moi_mo: 0 })).toBe(0);
    expect(choConLai({ type: "FREE", capacity: null, dang_giu: 40, moi_mo: 0 })).toBeNull();
  });

  it("CLB của một buổi xếp theo tên; giai đoạn mở; lý do 10..500 ký tự", () => {
    const c = (id: string, name: string, day: string) => ({ id, name, day_id: day, type: "LIMITED", capacity: 1, dang_giu: 0, moi_mo: 0 });
    expect(clbCuaBuoi([c("1", "Vẽ", "d1"), c("2", "Bóng rổ", "d1"), c("3", "Cờ", "d2")], "d1").map((x) => x.id)).toEqual(["2", "1"]);
    expect(moDoiTay("PUBLISHED")).toBe(true);
    expect(moDoiTay("MONITORING")).toBe(true);
    expect(moDoiTay("ALLOCATED")).toBe(false);
    expect(lyDoHopLe("ngắn")).toBe(false);
    expect(lyDoHopLe("  Lịch học bù trùng buổi  ")).toBe(true);
    expect(lyDoHopLe("x".repeat(501))).toBe(false);
  });
});
