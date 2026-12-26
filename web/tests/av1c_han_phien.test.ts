// AV1 (ASVS 7.3): việc chạy theo lịch xoá phiên quá hạn bằng đúng hai con số ở một chỗ; hỏng thì việc khác vẫn chạy.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const goi: [string, unknown[]][] = [];
let hongPhien = false;
let hongNhac = false;
vi.mock("@/lib/db/admin", () => ({
  sqlDichVu: () => async (q: string, p: unknown[]) => {
    goi.push([q, p]);
    if (hongNhac && q.includes("quet_nhac_han")) throw new Error("hong");
    if (q.includes("av1_don_phien")) {
      if (hongPhien) throw new Error("chua co ham");
      return [{ av1_don_phien: 2 }];
    }
    return [{ quet_nhac_han: 0, quet_loi_moi: {}, lay_thu_can_gui: [], lay_push_can_gui: [] }];
  },
}));
vi.mock("@/lib/phan_tich/loi_may_chu", () => ({ baoLoiMayChu: async () => {} }));
vi.mock("server-only", () => ({}));

const { GET } = await import("@/app/api/cron/thong-bao/route");
const { HAN_PHIEN } = await import("@/lib/auth/han_phien");
const req = () => new Request("https://x.test/api/cron/thong-bao", { headers: { authorization: "Bearer " + "s".repeat(32) } });

beforeEach(() => { goi.length = 0; hongPhien = false; hongNhac = false; vi.stubEnv("CRON_SECRET", "s".repeat(32)); });
afterEach(() => vi.unstubAllEnvs());

describe("dọn phiên quá hạn", () => {
  it("30 ngày tối đa, 7 ngày không dùng", () => expect(HAN_PHIEN).toEqual({ toiDaNgay: 30, khongDungNgay: 7 }));
  it("gọi hàm với hai con số và báo số phiên đã xoá", async () => {
    const r = await (await GET(req())).json();
    expect(goi.find(([q]) => q.includes("av1_don_phien"))?.[1]).toEqual([30, 7]);
    expect(r.data.phien_het_han).toBe(2);
  });
  it("bước nhắc hạn hỏng thì phiên quá hạn vẫn được dọn", async () => {
    hongNhac = true;
    expect((await GET(req())).status).toBe(500);
    expect(goi.some(([q]) => q.includes("av1_don_phien"))).toBe(true);
  });
  it("thư tài khoản chỉ được giữ chỗ sau khi thư nhắc đã lấy xong, để không mất thư", async () => {
    vi.stubEnv("BREVO_API_KEY", "khoa-gia");
    vi.stubEnv("EMAIL_GUI_TU", "a@t.test");
    await GET(req());
    const ten = goi.map(([q]) => q);
    expect(ten.findIndex((q) => q.includes("av1_bao_lien_ket"))).toBeGreaterThan(ten.findIndex((q) => q.includes("lay_thu_can_gui")));
  });
  it("hàm chưa có thì lịch vẫn chạy xong", async () => {
    hongPhien = true;
    const res = await GET(req());
    expect(res.status).toBe(200);
    expect((await res.json()).data.loi_phien).toBe(true);
  });
});
