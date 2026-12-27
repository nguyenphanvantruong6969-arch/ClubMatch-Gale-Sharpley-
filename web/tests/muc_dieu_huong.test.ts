import { describe, expect, it } from "vitest";
import vi from "../messages/vi.json";
import en from "../messages/en.json";
import { congCua, nhomQuanTri } from "../src/lib/portal/muc_dieu_huong";

const KY = "00000000-0000-4000-8000-000000000002";
const nhom = (trang: string, passkey = false) => nhomQuanTri(congCua(trang)!, passkey);
const phang = (trang: string, passkey = false) => nhom(trang, passkey).flatMap((n) => n.muc);
const dangXem = (trang: string) => phang(trang).filter((m) => m.dang).map((m) => [m.khoa, m.dang]);

describe("BT3: thanh điều hướng của cổng quản trị", () => {
  it("chỉ địa chỉ trong cổng mới có cổng", () => {
    expect(congCua("/")).toBeNull();
    expect(congCua("/demo")).toBeNull();
    expect(congCua("/self-check/abc")).toBeNull();
    expect(congCua("/a/thpt-mau/hoc-ky")).toEqual({ vai: "a", org: "thpt-mau", phan: ["hoc-ky"] });
    expect(congCua("/s/thpt-mau")?.vai).toBe("s");
    // Địa chỉ thật có thể mang tiền tố ngôn ngữ, và trang chính của cổng phải giữ được mã trường.
    for (const d of ["/a/thpt-mau", "/vi/a/thpt-mau", "/en/a/thpt-mau"]) expect(congCua(d), d).toEqual({ vai: "a", org: "thpt-mau", phan: [] });
  });

  it("luôn đúng một mục được đánh dấu đang xem", () => {
    expect(dangXem("/a/thpt-mau")).toEqual([["qtTongQuan", "page"]]);
    expect(dangXem("/a/thpt-mau/hoc-ky")).toEqual([["qtTatCa", "page"]]);
    expect(dangXem(`/a/thpt-mau/hoc-ky/${KY}`)).toEqual([["qtHocKy", "page"]]);
    expect(dangXem(`/a/thpt-mau/hoc-ky/${KY}/phan-bo`)).toEqual([["qtHocKy", "true"]]);
    expect(dangXem(`/a/thpt-mau/hoc-ky/${KY}/tien-do`)).toEqual([["qtTienDo", "page"]]);
    expect(dangXem("/a/thpt-mau/thanh-vien/nhap")).toEqual([["qtThanhVien", "true"]]);
  });

  it("nhóm học kỳ đang xem chỉ hiện khi ở trong một học kỳ; bước xác nhận thứ hai theo cờ", () => {
    expect(nhom("/a/thpt-mau").map((n) => n.ten)).toEqual([null, "qtNhomTruong"]);
    expect(nhom(`/a/thpt-mau/hoc-ky/${KY}`).map((n) => n.ten)).toEqual([null, "qtNhomDangXem", "qtNhomTruong"]);
    expect(phang("/a/thpt-mau").some((m) => m.khoa === "qtPasskey")).toBe(false);
    expect(phang("/a/thpt-mau", true).some((m) => m.khoa === "qtPasskey")).toBe(true);
  });

  it("mọi mục và tên nhóm có chữ ở cả hai ngôn ngữ", () => {
    const nhan = [...nhom(`/a/thpt-mau/hoc-ky/${KY}`, true).flatMap((n) => [...(n.ten ? [n.ten] : []), ...n.muc.map((m) => m.khoa)]), "qtNhan"];
    for (const m of [vi, en]) for (const k of nhan) expect((m.nav as Record<string, string>)[k], k).toBeTruthy();
  });
});
