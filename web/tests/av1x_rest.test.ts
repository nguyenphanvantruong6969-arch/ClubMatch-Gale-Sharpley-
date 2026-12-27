import { afterEach, describe, expect, it, vi } from "vitest";
import { Rest } from "../src/lib/db/rest";

const tra = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const rest = (goi: (u: RequestInfo | URL, i?: RequestInit) => Promise<Response>, token = "t") => new Rest({ url: "https://x.test/neondb" }, token, goi as typeof fetch);
const nhatKy = () => vi.spyOn(console, "log").mockImplementation(() => {});
afterEach(() => vi.restoreAllMocks());

describe("AV1: lời gọi Data API (ASVS 13.1.3, 16.3.4, 4.2.5, 15.4.3)", () => {
  it("có thời gian chờ; lỗi kết nối và quá chờ được ghi, không kèm địa chỉ", async () => {
    const log = nhatKy();
    let tinHieu: unknown;
    const r = await rest(async (_u, i) => { tinHieu = i?.signal; throw new DOMException("x", "TimeoutError"); }).select("club", "id=eq.bi-mat");
    expect(tinHieu).toBeInstanceOf(AbortSignal);
    expect(r.errors[0].code).toBe("khong_ket_noi");
    expect(String(log.mock.calls[0][0])).toContain('"ly_do":"data_api_cho"');
    expect(String(log.mock.calls[0][0])).not.toContain("bi-mat");
  });
  it("địa chỉ hay token quá dài thì không gửi", async () => {
    nhatKy();
    const goi = vi.fn(async () => tra(200, []));
    expect((await rest(goi).select("club", `id=in.(${"a".repeat(12_000)})`)).errors[0].code).toBe("du_lieu_sai");
    expect((await rest(goi, "a".repeat(9_000)).select("club")).errors[0].code).toBe("khong_dang_nhap");
    expect(goi).not.toHaveBeenCalled();
  });
  it("bế tắc thì thử lại đúng một lần; lỗi khác không thử lại", async () => {
    let lan = 0;
    const r = await rest(async () => (++lan === 1 ? tra(500, { code: "40P01" }) : tra(200, { ok: true, data: 1, errors: [] }))).rpc("f", {});
    expect([lan, r.ok]).toEqual([2, true]);
    lan = 0;
    await rest(async () => { lan++; return tra(500, { code: "40001" }); }).rpc("f", {});
    expect(lan).toBe(2);
    lan = 0;
    await rest(async () => { lan++; return tra(409, { code: "23505" }); }).rpc("f", {});
    expect(lan).toBe(1);
  });
});
