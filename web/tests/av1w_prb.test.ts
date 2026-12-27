import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { xuLyLamBai } = await import("../src/lib/lam_bai/api");
const { quaNhip } = await import("../src/lib/bao_mat/nhip");
const { noiDungThu } = await import("../src/lib/thong_bao/email");

const A = "00000000-0000-4000-8000-00000000000a";
const Q = "00000000-0000-4000-8000-00000000000b";
const than = JSON.stringify({ attempt: A, question: Q, type: "video/mp4", size: 1000 });
const kho = { kyTaiLen: async () => ({ token: "t", pathname: "p" }), xemTep: async () => null, dauTep: async () => null, ghiTep: async () => {} };
const dich = (conCho: () => Response) => (async (u: RequestInfo | URL) =>
  String(u).includes("media_giu_cho") ? conCho() : new Response("true")) as typeof fetch;
const taiLen = (goi: typeof fetch) => xuLyLamBai("tai-len", than, { url: "https://x.test/neondb" }, "t", goi, () => "abcdef1234", kho);

describe("AV1: hạn mức tệp mỗi học sinh (ASVS 5.2.4)", () => {
  it("hạn mức đầy đúng lúc ghi sổ (hai lượt song song) thì báo đúng mã, không báo mất mạng", async () => {
    const day = { ...kho, xemTep: async () => ({ size: 1000, mime: "video/mp4" }), dauTep: async () => new Uint8Array([0, 0, 0, 32, 102, 116, 121, 112, 105, 115, 111, 109]),
      ghiTep: async () => { throw new Error("media_het_han_muc"); } };
    const t = JSON.stringify({ attempt: A, question: Q, path: `${A}/${Q}/abcdef1234.mp4` });
    const r = await xuLyLamBai("xac-nhan-tep", t, { url: "https://x.test/neondb" }, "t", dich(() => new Response("true")), () => "x", day);
    expect(r.body).toMatchObject({ ok: false, errors: [{ code: "het_han_muc_tep" }] });
  });
  it("hết hạn mức thì không cấp quyền tải, có mã riêng", async () => {
    const r = await taiLen(dich(() => new Response("false")));
    expect(r.body).toMatchObject({ ok: false, errors: [{ code: "het_han_muc_tep" }] });
  });
  it("còn chỗ, hoặc cơ sở dữ liệu chưa có hàm (404), thì tải như trước", async () => {
    for (const tra of [() => new Response("true"), () => new Response('{"code":"PGRST202"}', { status: 404 })]) {
      expect((await taiLen(dich(tra))).body.ok).toBe(true);
    }
  });
});

describe("AV1: hỏi trần nhịp thao tác (ASVS 2.4.1)", () => {
  it("chỉ chặn khi cơ sở dữ liệu trả đúng false; thiếu hàm thì cho qua", async () => {
    const rest = (r: unknown) => ({ rpc: async () => r }) as never;
    expect(await quaNhip(rest({ ok: true, data: false, errors: [] }), "appeal")).toBe(true);
    expect(await quaNhip(rest({ ok: true, data: true, errors: [] }), "appeal")).toBe(false);
    expect(await quaNhip(rest({ ok: false, data: null, errors: [{ code: "khong_tim_thay", params: {} }] }), "appeal")).toBe(false);
  });
});

describe("AV1: thư báo cấp lại mã (ASVS 6.3.7)", () => {
  it("không mang mã, không mang tên do người dùng đặt", () => {
    const t = noiDungThu({ kind: "cap_lai_ma", email: "a@b.vn", ten: "<b>X</b>", closes_at: null, term_name: null, org_name: null, org_slug: null } as never, "https://site");
    expect(t.html).not.toContain("<b>");
    expect(t.van).toContain("cấp lại mã");
    expect(t.html).toContain('href="https://site"');
  });
});
