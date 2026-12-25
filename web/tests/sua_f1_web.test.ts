import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

// ---- B14: route cron không lộ nguyên văn lỗi SQL
const sqlMock = vi.fn();
vi.mock("@/lib/db/admin", () => ({ sqlDichVu: () => sqlMock }));

// ---- S7: dữ liệu đổi giữa lúc đọc và lúc ghi
const docNguonXuat = vi.fn();
vi.mock("@/lib/hoc_ky/du_lieu", () => ({
  docHocKy: async () => ({ ok: true, data: { id: "t1", phase: "CLOSED" }, errors: [] }),
  docNguonXuat: (...a: unknown[]) => docNguonXuat(...a),
  ghepDauVaoXuat: (n: unknown) => n,
  demBaiChuaCham: async () => ({ ok: true, data: 0, errors: [] }),
}));
vi.mock("@/lib/hoc_ky/xuat_so_nhap", () => ({ dungBanMau: (d: unknown) => d }));
vi.mock("@/lib/phan_bo/ket_qua", () => ({
  bamDauVao: (d: unknown) => JSON.stringify(d),
  banDoTuNguon: () => ({}),
  coTheXep: () => true,
  ghepKetQua: () => ({ ok: true, rows: [] }),
}));

import { GET } from "../src/app/api/cron/thong-bao/route";
import { xepThu } from "../src/lib/phan_bo/chay";

const DAY = "x".repeat(64);

beforeEach(() => {
  sqlMock.mockReset();
  docNguonXuat.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("SUA-F1 B14 cron thông báo", () => {
  const req = () => new Request("https://x.test/api/cron/thong-bao", { headers: { authorization: "Bearer " + "s".repeat(32) } });
  it("lỗi SQL -> 500 với mã loi_chung, không lộ chữ gốc", async () => {
    vi.stubEnv("CRON_SECRET", "s".repeat(32));
    sqlMock.mockRejectedValue(new Error('password authentication failed for user "neondb_owner" at ep-secret-host'));
    const res = await GET(req());
    const text = await res.text();
    expect(res.status).toBe(500);
    expect(JSON.parse(text)).toEqual({ ok: false, data: null, errors: [{ code: "loi_chung", params: {} }] });
    expect(text).not.toMatch(/neondb|password|ep-secret/);
  });
  it("không có bí mật cron thì vẫn 503/401 như cũ", async () => {
    expect((await GET(req())).status).toBe(503);
    vi.stubEnv("CRON_SECRET", "s".repeat(32));
    expect((await GET(new Request("https://x.test/api/cron/thong-bao"))).status).toBe(401);
  });
});

describe("SUA-F1 S7 kiểm lại dữ liệu ngay trước khi ghi", () => {
  const p = { rest: { rpc: async () => ({ ok: true, data: true, errors: [] }) }, token: "tk", uid: "u1" } as unknown as Parameters<typeof xepThu>[0];
  function chuanBi(lanDoc: unknown[]) {
    vi.stubEnv("DATABASE_URL", "postgresql://u:p@ep-x.neon.tech/neondb");
    const goi: string[] = [];
    sqlMock.mockImplementation(async (text: string) => {
      goi.push(text);
      if (text.includes("lay_hat_giong")) return [{ kq: { ok: true, data: { seed: 5, dau_van_tay: "dvt" }, errors: [] } }];
      return [{ kq: { ok: true, data: { run_id: "r1", stats: {} }, errors: [] } }];
    });
    let n = 0;
    docNguonXuat.mockImplementation(async () => ({ ok: true, data: { hocSinh: [{ id: "m1" }], ...(lanDoc[Math.min(n++, lanDoc.length - 1)] as object) }, errors: [] }));
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ ok: true, errors: [], data: { seed: 5, run_id: 1, sha256: DAY, rows: [], stb: [], ly_do: [] } })));
    return goi;
  }
  it("dữ liệu đổi giữa hai lần đọc -> du_lieu_da_doi và KHÔNG gọi ghi_lan_xep", async () => {
    const goi = chuanBi([{ v: 1 }, { v: 2 }]);
    const kq = await xepThu(p, "t1", "https://x.test");
    expect(kq.ok).toBe(false);
    expect(kq.errors[0].code).toBe("du_lieu_da_doi");
    expect(goi.some((g) => g.includes("ghi_lan_xep"))).toBe(false);
  });
  it("dữ liệu không đổi -> ghi_lan_xep một lần", async () => {
    const goi = chuanBi([{ v: 1 }]);
    const kq = await xepThu(p, "t1", "https://x.test");
    expect(kq.ok).toBe(true);
    expect(goi.filter((g) => g.includes("ghi_lan_xep"))).toHaveLength(1);
  });
});
