// PK1 lô 3: mã chạy trên bản chính TRƯỚC khi ba migration passkey được chạy. Không việc nào của trang được hỏng vì thiếu hàm.
import { beforeEach, describe, expect, it, vi } from "vitest";

const loiPg = (code: string) => Object.assign(new Error("function does not exist"), { code });
const bao = vi.hoisted(() => vi.fn());
let maLoi = "42883";
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, getAll: () => [] }) }));
vi.mock("@/lib/phan_tich/loi_may_chu", () => ({ baoLoiMayChu: bao }));
vi.mock("@/lib/db/admin", () => ({
  sqlDichVu: () => async (q: string) => {
    if (/pk1_|app\.pk_/.test(q)) throw loiPg(maLoi);
    if (q.includes("av1_thu_cap_lai_ma")) return [{ ds: [{ id: "1", kind: "cap_lai_ma", email: "a@b.vn", ten: null }] }];
    return [{ quet_nhac_han: 0, quet_loi_moi: {}, lay_thu_can_gui: [], lay_push_can_gui: [], av1_don_phien: 0, av1_bao_lien_ket: [] }];
  },
}));
const { GET } = await import("@/app/api/cron/thong-bao/route");
const { docTrangThai } = await import("@/lib/passkey/xu_ly");
const chay = () => GET(new Request("https://x.test/api/cron/thong-bao", { headers: { authorization: "Bearer " + "s".repeat(32) } }));

beforeEach(() => {
  maLoi = "42883";
  bao.mockReset();
  vi.stubEnv("CRON_SECRET", "s".repeat(32));
  vi.stubEnv("BREVO_API_KEY", "khoa-gia");
  vi.stubEnv("EMAIL_GUI_TU", "a@t.test");
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 201 })));
  vi.spyOn(console, "log").mockImplementation(() => {});
});

describe("cơ sở dữ liệu chưa có hàm passkey", () => {
  it("việc theo lịch vẫn chạy xong, vẫn gửi thư khác, không báo lỗi", async () => {
    const r = await chay();
    expect(r.status).toBe(200);
    expect((await r.json()).data).toMatchObject({ da_gui: 1, hong: 0 });
    expect(bao).not.toHaveBeenCalled();
  });
  it("lỗi khác của hàm thư thì vẫn gửi phần còn lại nhưng có báo lỗi", async () => {
    maLoi = "42501";
    expect((await (await chay()).json()).data.da_gui).toBe(1);
    expect(bao).toHaveBeenCalled();
  });
  it("trang xác nhận nhận một lỗi đọc được, không ném ra ngoài", async () => {
    const { sqlDichVu } = await import("@/lib/db/admin");
    expect(await docTrangThai({ uid: "u", phien: "ab", sql: sqlDichVu() } as never)).toMatchObject({ ok: false, errors: [{ code: "khong_ket_noi" }] });
  });
});
