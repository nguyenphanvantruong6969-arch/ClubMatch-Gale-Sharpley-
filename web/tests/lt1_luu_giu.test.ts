import { describe, expect, it, vi } from "vitest";
import { batDon, donNeuBat } from "../src/lib/luu_giu/don";

describe("LT1 dọn dữ liệu tạm hết hạn", () => {
  it("mặc định không bật, không gọi SQL", async () => {
    const sql = vi.fn();
    expect(batDon({})).toBe(false);
    expect(batDon({ DON_DU_LIEU: "true" })).toBe(false);
    expect(await donNeuBat(sql as never, {})).toEqual({ bo_qua: true });
    expect(sql).not.toHaveBeenCalled();
  });
  it("bật thì gọi chế độ xoá và trả số dòng", async () => {
    const sql = vi.fn().mockResolvedValue([{ kq: { ok: true, data: { chi_dem: false, so_dong: { invite: 2 } } } }]);
    expect(await donNeuBat(sql as never, { DON_DU_LIEU: "1" })).toEqual({ da_don: { invite: 2 } });
    expect(sql.mock.calls[0][0]).toContain("don_du_lieu_het_han(false)");
  });
  it("lỗi hoặc chế độ chỉ đọc -> don_loi, không ném", async () => {
    const hong = vi.fn().mockRejectedValue(new Error("password for neondb_owner"));
    expect(await donNeuBat(hong as never, { DON_DU_LIEU: "1" })).toEqual({ don_loi: true });
    const chiDoc = vi.fn().mockResolvedValue([{ kq: { ok: false, errors: [{ code: "chi_doc_dang_bat" }] } }]);
    expect(await donNeuBat(chiDoc as never, { DON_DU_LIEU: "1" })).toEqual({ don_loi: true });
  });
});
