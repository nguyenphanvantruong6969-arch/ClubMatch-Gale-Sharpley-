/**
 * GL7: việc chạy theo lịch hỏng thì phải tới được người. Trước: route cron nuốt lỗi (chỉ trả 500), thư hay thông báo đẩy gửi hỏng vẫn
 * trả 200 và workflow vẫn xanh. Dữ liệu MÔ PHỎNG.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "../src/app/api/cron/thong-bao/route";

vi.mock("server-only", () => ({}));
const bao = vi.hoisted(() => vi.fn());
vi.mock("@/lib/phan_tich/loi_may_chu", () => ({ baoLoiMayChu: bao }));
const sql = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db/admin", () => ({ sqlDichVu: () => sql }));
const gui = vi.hoisted(() => ({ hong: [] as string[] }));
vi.mock("@/lib/thong_bao/email", () => ({
  dungBiMat: () => true,
  cauHinhThu: () => ({ ok: true, cfg: {} }),
  tranNgay: () => 10,
  guiHangLoat: async () => ({ daGui: 1, hong: gui.hong }),
}));

const goi = () => GET(new Request("https://x.test/api/cron/thong-bao", { headers: { authorization: "Bearer x" } }));
const ten = () => bao.mock.calls.map((c) => (c[0] as Error).name);

beforeEach(() => {
  bao.mockReset();
  sql.mockReset();
  gui.hong = [];
  vi.unstubAllEnvs();
  vi.stubEnv("CRON_SECRET", "s".repeat(32));
  sql.mockImplementation(async () => [{ quet_nhac_han: 0, quet_loi_moi: {}, lay_thu_can_gui: [] }]);
});

describe("GL7 cron thông báo", () => {
  it("chạy trọn vẹn thì không báo gì", async () => {
    expect((await goi()).status).toBe(200);
    expect(bao).not.toHaveBeenCalled();
  });

  it("lỗi SQL: trả 500 như trước và báo lỗi máy chủ", async () => {
    sql.mockRejectedValue(new TypeError("chữ có thể chứa dữ liệu"));
    expect((await goi()).status).toBe(500);
    expect(ten()).toEqual(["TypeError"]);
    expect(bao.mock.calls[0][2]).toMatchObject({ routePath: "/api/cron/thong-bao" });
  });

  it("có thư gửi hỏng: vẫn 200 (thư hỏng được trả lại hàng đợi) nhưng báo lỗi", async () => {
    gui.hong = ["a"];
    const r = await goi();
    expect(r.status).toBe(200);
    expect((await r.json()).data.hong).toBe(1);
    expect(ten()).toEqual(["ThuGuiHong"]);
  });
});

describe("GL7 workflow", () => {
  const doc = (f: string) => readFileSync(new URL(`../../.github/workflows/${f}`, import.meta.url), "utf8");

  it("thong-bao.yml đỏ khi có thư hỏng hoặc đẩy hỏng, xanh khi sạch", () => {
    const loc = /jq -e '([^']+)' ket_qua\.json/.exec(doc("thong-bao.yml"))?.[1];
    expect(loc).toBeTruthy();
    const dat = (data: object) => {
      try {
        execFileSync("jq", ["-e", loc!], { input: JSON.stringify({ ok: true, data }), stdio: ["pipe", "ignore", "ignore"] });
        return true;
      } catch {
        return false;
      }
    };
    expect(dat({ hong: 0, day: { da_day: 1, may_hong: 1 } })).toBe(true);
    expect(dat({ da_gui: 0, thieu: ["BREVO_API_KEY"], day: { thieu: ["VAPID_PRIVATE_KEY"] } })).toBe(true);
    expect(dat({ hong: 2, day: {} })).toBe(false);
    expect(dat({ hong: 0, day: { loi: true } })).toBe(false);
  });

  it("kiem-song.yml mở trang thật theo lịch", () => {
    const y = doc("kiem-song.yml");
    expect(y).toContain("schedule:");
    expect(y).toContain("https://clubmatch-mauve.vercel.app");
  });
});
