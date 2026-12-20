import { describe, expect, it } from "vitest";
import vi from "../messages/vi.json";

// PX3: giọng "em" với học sinh ở trang kết quả; "nguyện vọng" cho thứ tự mong muốn.
const flat = (o: unknown): string[] => (typeof o === "string" ? [o] : o && typeof o === "object" ? Object.values(o).flatMap(flat) : []);

describe("PX3: từ vựng tiếng Việt", () => {
  it("trang kết quả gọi học sinh là em; chỉ còn 'bạn' khi nói về học sinh khác", () => {
    for (const s of flat(vi.ketQua)) expect(s.replace(/các bạn|bạn khác|bạn kế tiếp/g, "")).not.toMatch(/\b[Bb]ạn\b/);
  });
  it("thông báo gửi học sinh dùng em", () => {
    const l = vi.thongBao.loai as Record<string, string>;
    for (const k of ["nhac_dang_ky", "khieu_nai_tra_loi", "vong_2_ket_qua", "phu_huynh_lien_ket", "phu_huynh_bo_lien_ket"]) expect(l[k]).not.toMatch(/\bbạn\b/);
  });
  it("thứ tự mong muốn là nguyện vọng, không phải lựa chọn", () => {
    expect(vi.ketQua.cacLuaChonKhac).toBe("Các nguyện vọng khác của em");
    expect(flat(vi.ketQua).join(" ")).not.toContain("lựa chọn");
    expect(vi.dongY.loi.khong_luu_duoc).not.toContain("lựa chọn");
  });
  it("tên đúng là Gale–Shapley", () => {
    expect(JSON.stringify(vi)).not.toMatch(/Gale-Sharpley|Gale Shapley/);
  });
});
