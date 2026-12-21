import { describe, expect, it } from "vitest";
import vi from "../messages/vi.json";

// PX3 (cập nhật PX3-FIX1, Truong 2026-12-21: «đổi "em" thành từ trung tính về tuổi»): xưng hô trung tính "bạn" với người dùng,
// "học sinh" khi nói về người khác; "nguyện vọng" cho thứ tự mong muốn.
const flat = (o: unknown): string[] => (typeof o === "string" ? [o] : o && typeof o === "object" ? Object.values(o).flatMap(flat) : []);

describe("PX3: từ vựng tiếng Việt", () => {
  it("không còn xưng «em» với người dùng ở bất kỳ chuỗi nào (chỉ còn «trẻ em» là thuật ngữ pháp lý)", () => {
    for (const s of flat(vi)) expect(s.replace(/[Tt]rẻ em|\{em\}/g, ""), s.slice(0, 60)).not.toMatch(/(?<![\wÀ-ỹ])[Ee]m(?![\wÀ-ỹ])/);
  });
  it("trang kết quả và thông báo gửi học sinh gọi là «bạn»", () => {
    expect(vi.ketQua.lede).toMatch(/\bbạn\b/);
    const l = vi.thongBao.loai as Record<string, string>;
    for (const k of ["nhac_dang_ky", "khieu_nai_tra_loi", "vong_2_ket_qua", "phu_huynh_lien_ket", "phu_huynh_bo_lien_ket"]) expect(l[k]).toMatch(/\bbạn\b/);
  });
  it("thứ tự mong muốn là nguyện vọng, không phải lựa chọn", () => {
    expect(vi.ketQua.cacLuaChonKhac).toBe("Các nguyện vọng khác của bạn");
    expect(flat(vi.ketQua).join(" ")).not.toContain("lựa chọn");
    expect(vi.dongY.loi.khong_luu_duoc).not.toContain("lựa chọn");
  });
  it("tên đúng là Gale–Shapley", () => {
    expect(JSON.stringify(vi)).not.toMatch(/Gale-Sharpley|Gale Shapley/);
  });
});
