import { describe, expect, it, vi } from "vitest";
import { chuanHoaLyDo, soNgayCon } from "@/lib/luu_giu/yeu_cau_xoa";
import { mucHopLe, xoaTepCho } from "@/lib/luu_giu/xoa_tep";

const P = "11111111-1111-1111-1111-111111111111/22222222-2222-2222-2222-222222222222/bai.mp4";
const THU_MUC = "11111111-1111-1111-1111-111111111111/";

describe("LT2 lý do và số ngày", () => {
  it("lý do rỗng = không có; quá dài hoặc ký tự điều khiển = sai", () => {
    expect(chuanHoaLyDo("  ")).toEqual({ ok: true, ly_do: null });
    expect(chuanHoaLyDo(" Chuyển trường ")).toEqual({ ok: true, ly_do: "Chuyển trường" });
    expect(chuanHoaLyDo("x".repeat(301)).ok).toBe(false);
    expect(chuanHoaLyDo("a\u0007b").ok).toBe(false);
  });
  it("số ngày còn làm tròn lên, không âm", () => {
    const now = Date.parse("2026-12-20T00:00:00Z");
    expect(soNgayCon("2027-01-19T00:00:00Z", now)).toBe(30);
    expect(soNgayCon("2026-12-20T01:00:00Z", now)).toBe(1);
    expect(soNgayCon("2026-12-01T00:00:00Z", now)).toBe(0);
  });
});

describe("LT2 xoá tệp Blob theo hàng đợi", () => {
  const env = { DON_DU_LIEU: "1" };

  it("tắt (mặc định) hoặc không có khoá Blob thì không làm gì", async () => {
    const sql = vi.fn();
    expect(await xoaTepCho(sql as never, vi.fn(), {})).toEqual({ bo_qua: true });
    expect(await xoaTepCho(sql as never, null, env)).toEqual({ bo_qua: true });
    expect(sql).not.toHaveBeenCalled();
  });

  it("mục hợp lệ: một tệp hoặc thư mục một lượt làm; không gì khác", () => {
    expect(mucHopLe(P)).toBe(true);
    expect(mucHopLe(THU_MUC)).toBe(true);
    for (const x of ["../../khac/tep", "", "11111111-1111-1111-1111-111111111111", "/" + P, P + "/x", 3]) expect(mucHopLe(x)).toBe(false);
  });

  it("xoá trên Blob TRƯỚC, rồi mới gỡ khỏi hàng đợi; mục sai dạng chỉ bị gỡ", async () => {
    const thuTu: string[] = [];
    const sql = vi.fn(async (q: string, _p: unknown[]) => {
      void _p;
      thuTu.push(q.includes("lay_tep") ? "lay" : "go");
      return q.includes("lay_tep") ? [{ ds: [P, THU_MUC, "../../khac/tep"] }] : [{ n: 3 }];
    });
    const xoa = vi.fn(async () => { thuTu.push("blob"); });
    expect(await xoaTepCho(sql as never, xoa, env)).toEqual({ tep_da_xoa: 2, muc_sai: 1 });
    expect(xoa).toHaveBeenCalledWith([P, THU_MUC]);
    expect(thuTu).toEqual(["lay", "blob", "go"]);
    expect(sql.mock.calls[1][1]).toEqual([[P, THU_MUC, "../../khac/tep"]]);
  });

  it("Blob hỏng thì KHÔNG gỡ khỏi hàng đợi (lần sau thử lại)", async () => {
    const sql = vi.fn(async (q: string, _p: unknown[]) => (void _p, q.includes("lay_tep") ? [{ ds: [P] }] : [{ n: 1 }]));
    const xoa = vi.fn(async () => { throw new Error("mạng"); });
    expect(await xoaTepCho(sql as never, xoa, env)).toEqual({ tep_loi: true });
    expect(sql).toHaveBeenCalledTimes(1);
  });

  it("hàng đợi rỗng: không gọi Blob", async () => {
    const xoa = vi.fn();
    const sql = vi.fn(async () => [{ ds: [] }]);
    expect(await xoaTepCho(sql as never, xoa, env)).toEqual({ tep_da_xoa: 0 });
    expect(xoa).not.toHaveBeenCalled();
  });
});
