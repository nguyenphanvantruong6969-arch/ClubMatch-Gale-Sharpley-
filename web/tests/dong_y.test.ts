import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { CAN_DONG_Y, PHIEN_BAN_DIEU_KHOAN, PHIEN_BAN_QUYEN_RIENG_TU, PHIEN_BAN_THOA_THUAN_DU_LIEU, thieuDongY, truyVanDongY } from "../src/lib/dong_y/phien_ban";
import { docFlash } from "../src/lib/portal/dieu_huong";

describe("A5: đồng ý điều khoản và quyền riêng tư", () => {
  it("chưa có gì thì thiếu cả hai, theo thứ tự cố định", () => {
    expect(thieuDongY([])).toEqual(["tos", "privacy"]);
  });
  it("đủ hai văn bản ở phiên bản hiện tại thì không thiếu gì", () => {
    expect(thieuDongY([{ kind: "privacy", version: PHIEN_BAN_QUYEN_RIENG_TU }, { kind: "tos", version: PHIEN_BAN_DIEU_KHOAN }])).toEqual([]);
  });
  it("đồng ý phiên bản cũ thì bị hỏi lại", () => {
    expect(thieuDongY([{ kind: "tos", version: "2020-01" }, { kind: "privacy", version: PHIEN_BAN_QUYEN_RIENG_TU }])).toEqual(["tos"]);
  });
  it("bản ghi loại khác (phụ huynh, thỏa thuận trường) không thay được đồng ý của chính người dùng", () => {
    expect(thieuDongY([{ kind: "parent", version: PHIEN_BAN_DIEU_KHOAN }, { kind: "school_data", version: PHIEN_BAN_THOA_THUAN_DU_LIEU }])).toEqual(["tos", "privacy"]);
  });
  it("phiên bản hợp lệ với ràng buộc SQL (1–32 ký tự, mẫu của ky_thoa_thuan_du_lieu) và nói rõ là bản nháp", () => {
    for (const v of [...Object.values(CAN_DONG_Y), PHIEN_BAN_THOA_THUAN_DU_LIEU]) {
      expect(v).toMatch(/^[A-Za-z0-9._-]{1,32}$/);
      expect(v).toContain("draft");
    }
  });
  it("truy vấn chỉ đọc bản ghi của chính người dùng", () => {
    expect(truyVanDongY("11111111-1111-1111-1111-111111111111")).toBe("select=kind,version&user_id=eq.11111111-1111-1111-1111-111111111111&kind=in.(tos,privacy)");
  });
  it("thông báo đã ký đi qua được danh sách cho phép", () => {
    expect(docFlash({ ok: "daKyThoaThuan" })).toEqual({ ok: "daKyThoaThuan", params: {} });
  });
  it("lỗi chặn mở cổng có câu chữ ở cả hai ngôn ngữ", () => {
    for (const m of [vi, en] as unknown as Array<{ hocKy: { loi: Record<string, string>; chiTiet: Record<string, string> } }>) {
      expect(m.hocKy.loi.chua_ky_thoa_thuan_du_lieu).toBeTruthy();
      expect(m.hocKy.chiTiet.daKyThoaThuan).toBeTruthy();
    }
  });
});
