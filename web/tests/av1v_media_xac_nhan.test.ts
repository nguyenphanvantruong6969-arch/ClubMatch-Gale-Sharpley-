import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { ghiSoCai } = await import("../src/lib/media/kho");

const tep = { size: 10, mime: "video/mp4" };
const loiPg = (code: string) => Object.assign(new Error(code), { code });

describe("AV1: ghi sổ cái tệp trong một giao dịch (ASVS 15.4.2)", () => {
  it("cơ sở dữ liệu có hàm mới: trả đúng điều hàm trả, không chèn thẳng", async () => {
    for (const duoc of [true, false]) {
      const sql = vi.fn(async () => [{ duoc }]);
      expect(await ghiSoCai(sql as never, "p", "a", tep)).toBe(duoc);
      expect(sql).toHaveBeenCalledTimes(1);
    }
  });

  it("chưa chạy migration (không có hàm): ghi như trước", async () => {
    const goi: string[] = [];
    const sql = vi.fn(async (q: string) => {
      goi.push(q);
      if (q.includes("media_xac_nhan")) throw loiPg("42883");
      return [];
    });
    expect(await ghiSoCai(sql as never, "p", "a", tep)).toBe(true);
    expect(goi[1]).toContain("insert into public.media_object");
    expect(goi[1]).toContain("on conflict (path) do nothing");
  });

  it("lỗi khác không rơi về đường cũ", async () => {
    const sql = vi.fn(async () => { throw loiPg("25006"); });
    await expect(ghiSoCai(sql as never, "p", "a", tep)).rejects.toThrow("25006");
    expect(sql).toHaveBeenCalledTimes(1);
  });
});

describe("AV1: hết giờ chen vào giữa thì không xác nhận", () => {
  it("kho trả false: trả khong_du_quyen, không báo thành công", async () => {
    const { xuLyLamBai } = await import("../src/lib/lam_bai/api");
    const A = "00000000-0000-4000-8000-00000000000a";
    const Q = "00000000-0000-4000-8000-00000000000b";
    const path = `${A}/${Q}/abcdef1234.mp4`;
    const kho = {
      kyTaiLen: async () => ({ token: "t", pathname: path }),
      xemTep: async () => tep,
      dauTep: async () => new Uint8Array([0, 0, 0, 32, 102, 116, 121, 112]),
      ghiTep: async () => false,
    };
    const goi = (async () => new Response("true")) as typeof fetch;
    const r = await xuLyLamBai("xac-nhan-tep", JSON.stringify({ attempt: A, question: Q, path }), { url: "https://x.test/neondb" }, "t", goi, undefined, kho);
    expect(r.body).toMatchObject({ ok: false, errors: [{ code: "khong_du_quyen" }] });
  });
});
