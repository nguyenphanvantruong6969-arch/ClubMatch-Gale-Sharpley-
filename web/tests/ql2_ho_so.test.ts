import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { docGhiChu, GHI_CHU_MAX, NHAN_O, O_GHI_CHU } from "@/lib/phan_bo/ho_so";
import { docFlash } from "@/lib/portal/dieu_huong";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

describe("QL2 hồ sơ CLB", () => {
  it("ghi chú: ít nhất một ô, mỗi ô không quá 1000", () => {
    expect(docGhiChu(form({}))).toBeNull();
    expect(docGhiChu(form({ viec_tot: "  " }))).toBeNull();
    expect(docGhiChu(form({ goi_y: "x".repeat(GHI_CHU_MAX + 1) }))).toBeNull();
    expect(docGhiChu(form({ kho_khan: " a " }))).toEqual({ viec_tot: "", kho_khan: "a", goi_y: "" });
  });

  it("xuống dòng kiểu \\r\\n không làm ô vừa đủ bị từ chối", () => {
    const v = "a\r\n".repeat(GHI_CHU_MAX / 2);
    expect(docGhiChu(form({ viec_tot: v }))).not.toBeNull();
  });

  it("vi và en cùng khoá; thông báo sau khi ghi có lời", () => {
    expect(Object.keys(vi.hocKy.hoSo).sort()).toEqual(Object.keys(en.hocKy.hoSo).sort());
    for (const k of O_GHI_CHU) expect(vi.hocKy.hoSo[NHAN_O[k]]).toBeTruthy();
    for (const ok of ["daThemBanGiao", "daSuaBanGiao", "daXoaBanGiao", "daNoiHoSo", "daTachHoSo"] as const) {
      expect(docFlash({ ok })).toEqual({ ok, params: {} });
      expect(vi.hocKy.chiTiet[ok] && en.hocKy.chiTiet[ok]).toBeTruthy();
    }
    expect(vi.hocKy.loi.ho_so_trung_hoc_ky && en.hocKy.loi.ho_so_trung_hoc_ky).toBeTruthy();
  });

  it("lời tiếng Việt không xưng «em»", () => {
    expect(JSON.stringify(vi.hocKy.hoSo)).not.toMatch(/(^|[\s"])em([\s".,]|$)/i);
  });
});
