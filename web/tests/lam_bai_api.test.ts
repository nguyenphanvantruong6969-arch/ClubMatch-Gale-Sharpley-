import { describe, expect, it } from "vitest";
import { xuLyLamBai } from "../src/lib/lam_bai/api";

const cfg = { url: "https://x.supabase.co", anonKey: "anon" };
const A = "11111111-1111-4111-8111-111111111111";
const Q = "22222222-2222-4222-8222-222222222222";
type Goi = { url: string; init: RequestInit };
function gia(tra: (url: string, init: RequestInit) => { status: number; body: unknown }, ghi: Goi[] = []) {
  return (async (url: string, init: RequestInit) => {
    ghi.push({ url, init });
    const r = tra(url, init);
    return new Response(r.body === null ? "" : JSON.stringify(r.body), { status: r.status });
  }) as unknown as typeof fetch;
}
const sqlOk = (data: unknown = { x: 1 }) => () => ({ status: 200, body: { ok: true, data, errors: [] } });
const goiBody = (g: Goi) => JSON.parse(g.init.body as string);

describe("xuLyLamBai: gọi đúng hàm SQL bằng token của học sinh, chỉ trường trong danh sách trắng", () => {
  it.each([
    ["bat-dau", { challenge: A }, "bat_dau_thu_thach", { p_challenge: A }],
    ["lay-de", { attempt: A }, "lay_de_thi", { p_attempt: A }],
    ["nop-bai", { attempt: A }, "nop_bai", { p_attempt: A }],
    ["bao-co", { attempt: A, tab_hidden: 3 }, "bao_co", { p_attempt: A, p_tab_hidden: 3 }],
    ["luu-cau", { attempt: A, question: Q, response: { choice: 1 } }, "luu_cau", { p_attempt: A, p_question: Q, p_response: { choice: 1 } }],
  ])("%s -> rpc/%s", async (hd, than, ham, args) => {
    const ghi: Goi[] = [];
    const r = await xuLyLamBai(hd, JSON.stringify({ ...than, p_attempt: "TIEM", ham: "x", p_extra: 1 }), cfg, "tok-hs", gia(sqlOk(), ghi));
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ ok: true, data: { x: 1 }, errors: [] });
    expect(ghi.length).toBe(1);
    expect(ghi[0].url).toBe(`https://x.supabase.co/rest/v1/rpc/${ham}`);
    expect((ghi[0].init.headers as Record<string, string>).Authorization).toBe("Bearer tok-hs");
    expect(goiBody(ghi[0])).toEqual(args);                     // trường lạ (kể cả p_attempt tiêm vào) không đi qua
  });
  it("luu-cau cho phép response = null (hết giờ câu)", async () => {
    const ghi: Goi[] = [];
    await xuLyLamBai("luu-cau", JSON.stringify({ attempt: A, question: Q, response: null }), cfg, "t", gia(sqlOk(), ghi));
    expect(goiBody(ghi[0]).p_response).toBeNull();
  });
  it("lỗi nghiệp vụ của SQL đi qua nguyên vẹn với mã 200", async () => {
    const r = await xuLyLamBai("nop-bai", JSON.stringify({ attempt: A }), cfg, "t",
      gia(() => ({ status: 200, body: { ok: false, data: null, errors: [{ code: "qua_han_nop", params: {} }] } })));
    expect(r.status).toBe(200);
    expect(r.body.errors[0].code).toBe("qua_han_nop");
    expect(r.body.ok).toBe(false);
  });
  it("hết phiên -> 401, mất mạng -> 503", async () => {
    expect((await xuLyLamBai("lay-de", JSON.stringify({ attempt: A }), cfg, "t", gia(() => ({ status: 401, body: null })))).status).toBe(401);
    const roi = (async () => { throw new Error("net"); }) as unknown as typeof fetch;
    const r = await xuLyLamBai("lay-de", JSON.stringify({ attempt: A }), cfg, "t", roi);
    expect(r.status).toBe(503);
    expect(r.body.errors[0].code).toBe("khong_ket_noi");
  });
});

describe("xuLyLamBai: đầu vào xấu bị chặn trước khi gọi mạng", () => {
  const khongGoi = (async () => { throw new Error("không được gọi mạng"); }) as unknown as typeof fetch;
  it.each([
    ["hành động lạ", "xoa-het", "{}", 404],
    ["JSON hỏng", "lay-de", "{", 400],
    ["mảng thay vì đối tượng", "lay-de", "[]", 400],
    ["uuid sai", "lay-de", JSON.stringify({ attempt: "abc" }), 400],
    ["thiếu uuid", "bat-dau", "{}", 400],
    ["uuid kèm tiêm SQL", "nop-bai", JSON.stringify({ attempt: `${A}'; drop table attempt;--` }), 400],
    ["bao-co âm", "bao-co", JSON.stringify({ attempt: A, tab_hidden: -1 }), 400],
    ["bao-co quá lớn", "bao-co", JSON.stringify({ attempt: A, tab_hidden: 1001 }), 400],
    ["bao-co không nguyên", "bao-co", JSON.stringify({ attempt: A, tab_hidden: 1.5 }), 400],
    ["luu-cau thiếu response", "luu-cau", JSON.stringify({ attempt: A, question: Q }), 400],
    ["luu-cau response là chuỗi", "luu-cau", JSON.stringify({ attempt: A, question: Q, response: "x" }), 400],
    ["luu-cau response là mảng", "luu-cau", JSON.stringify({ attempt: A, question: Q, response: [1] }), 400],
    ["thân quá lớn", "luu-cau", JSON.stringify({ attempt: A, question: Q, response: { v: "x".repeat(5000) } }), 413],
    ["tai-len MIME lạ", "tai-len", JSON.stringify({ attempt: A, question: Q, type: "text/html", size: 10 }), 400],
    ["tai-len size 0", "tai-len", JSON.stringify({ attempt: A, question: Q, type: "video/mp4", size: 0 }), 400],
    ["tai-len size không nguyên", "tai-len", JSON.stringify({ attempt: A, question: Q, type: "video/mp4", size: 1.5 }), 400],
  ])("%s", async (_t, hd, than, status) => {
    const r = await xuLyLamBai(hd, than, cfg, "t", khongGoi);
    expect(r.status).toBe(status);
    expect(r.body.ok).toBe(false);
  });
});

describe("xuLyLamBai: tai-len (URL ký tải lên kho challenge-media)", () => {
  const than = JSON.stringify({ attempt: A, question: Q, type: "video/mp4", size: 5_000_000 });
  it("xin URL ký bằng token của học sinh, tên tệp ngẫu nhiên an toàn, trả URL tải lên đầy đủ", async () => {
    const ghi: Goi[] = [];
    const path = `${A}/${Q}/abcdef1234.mp4`;
    const r = await xuLyLamBai("tai-len", than, cfg, "tok-hs",
      gia(() => ({ status: 200, body: { url: `/object/upload/sign/challenge-media/${path}?token=T0K` } }), ghi), () => "abcdef1234");
    expect(ghi[0].url).toBe(`https://x.supabase.co/storage/v1/object/upload/sign/challenge-media/${path}`);
    expect((ghi[0].init.headers as Record<string, string>).Authorization).toBe("Bearer tok-hs");
    expect((ghi[0].init.headers as Record<string, string>)["x-upsert"]).toBe("false");
    expect(r.body).toEqual({ ok: true, data: { upload_url: `https://x.supabase.co/storage/v1/object/upload/sign/challenge-media/${path}?token=T0K`, path }, errors: [] });
  });
  it("kích thước vượt giới hạn bị từ chối ngay, không gọi kho", async () => {
    const khong = (async () => { throw new Error("x"); }) as unknown as typeof fetch;
    const r = await xuLyLamBai("tai-len", JSON.stringify({ attempt: A, question: Q, type: "video/mp4", size: 31_457_281 }), cfg, "t", khong);
    expect(r.body.errors[0].code).toBe("media_qua_lon");
  });
  it("kho từ chối (RLS) -> khong_du_quyen; kho trả URL lạ -> lỗi, không đưa URL cho trình duyệt", async () => {
    expect((await xuLyLamBai("tai-len", than, cfg, "t", gia(() => ({ status: 403, body: { error: "x" } })))).body.errors[0].code).toBe("khong_du_quyen");
    const r = await xuLyLamBai("tai-len", than, cfg, "t", gia(() => ({ status: 200, body: { url: "https://ke-xau.example/steal" } })), () => "abcdef1234");
    expect(r.status).toBe(502);
    expect(JSON.stringify(r.body)).not.toContain("ke-xau");
    const r2 = await xuLyLamBai("tai-len", than, cfg, "t", gia(() => ({ status: 200, body: { url: `/object/upload/sign/challenge-media/${A}/${Q}/KHAC.mp4?token=x` } })), () => "abcdef1234");
    expect(r2.status).toBe(502);
  });
  it("mất mạng -> 503", async () => {
    const roi = (async () => { throw new Error("net"); }) as unknown as typeof fetch;
    expect((await xuLyLamBai("tai-len", than, cfg, "t", roi)).status).toBe(503);
  });
});
