import { describe, expect, it } from "vitest";
import { xuLyLamBai } from "../src/lib/lam_bai/api";

const cfg = { url: "https://x.neon.tech/neondb" };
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
    expect(ghi[0].url).toBe(`https://x.neon.tech/neondb/rest/v1/rpc/${ham}`);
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

function khoGia(o: { tep?: { size: number; mime: string } | null; loiKy?: boolean; loiXem?: boolean; loiGhi?: boolean } = {}) {
  const ghi: { ky: [string, string][]; xem: string[]; so: [string, string, { size: number; mime: string }][] } = { ky: [], xem: [], so: [] };
  const kho = {
    async kyTaiLen(path: string, mime: string) {
      ghi.ky.push([path, mime]);
      if (o.loiKy) throw new Error("kho");
      return { token: "vercel_blob_client_TOK", pathname: `challenge-media/${path}` };
    },
    async xemTep(path: string) {
      ghi.xem.push(path);
      if (o.loiXem) throw new Error("kho");
      return o.tep === undefined ? { size: 5_000_000, mime: "video/mp4" } : o.tep;
    },
    async dauTep() {
      // đầu tệp thật của loại mà kho báo (WebM hoặc MP4)
      return o.tep?.mime === "video/webm" ? new Uint8Array([0x1a, 0x45, 0xdf, 0xa3]) : new Uint8Array([0, 0, 0, 32, 102, 116, 121, 112, 105, 115, 111, 109]);
    },
    async ghiTep(path: string, attempt: string, tep: { size: number; mime: string }) {
      if (o.loiGhi) throw new Error("db");
      ghi.so.push([path, attempt, tep]);
    },
  };
  return { kho, ghi };
}

describe("xuLyLamBai: tai-len (token tải lên Vercel Blob)", () => {
  const than = JSON.stringify({ attempt: A, question: Q, type: "video/mp4", size: 5_000_000 });
  const path = `${A}/${Q}/abcdef1234.mp4`;
  it("hỏi media_upload_ok bằng token của học sinh, rồi mới xin token cho đúng đường dẫn + MIME", async () => {
    const goiDb: Goi[] = [];
    const { kho, ghi } = khoGia();
    const r = await xuLyLamBai("tai-len", than, cfg, "tok-hs", gia(() => ({ status: 200, body: true }), goiDb), () => "abcdef1234", kho);
    expect(goiDb[0].url).toBe("https://x.neon.tech/neondb/rest/v1/rpc/media_upload_ok");
    expect((goiDb[0].init.headers as Record<string, string>).Authorization).toBe("Bearer tok-hs");
    expect(goiBody(goiDb[0])).toEqual({ p_name: path });
    expect(ghi.ky).toEqual([[path, "video/mp4"]]);
    expect(r.body).toEqual({ ok: true, data: { client_token: "vercel_blob_client_TOK", pathname: `challenge-media/${path}`, path }, errors: [] });
  });
  it("kích thước vượt giới hạn bị từ chối ngay, không gọi gì", async () => {
    const khong = (async () => { throw new Error("x"); }) as unknown as typeof fetch;
    const { kho, ghi } = khoGia();
    const r = await xuLyLamBai("tai-len", JSON.stringify({ attempt: A, question: Q, type: "video/mp4", size: 31_457_281 }), cfg, "t", khong, undefined, kho);
    expect(r.body.errors[0].code).toBe("media_qua_lon");
    expect(ghi.ky).toEqual([]);
  });
  it("SQL nói không (không phải bài của em, hết giờ, đã nộp) -> khong_du_quyen, không xin token", async () => {
    for (const body of [false, null, { ok: false, data: null, errors: [{ code: "x", params: {} }] }]) {
      const { kho, ghi } = khoGia();
      const r = await xuLyLamBai("tai-len", than, cfg, "t", gia(() => ({ status: 200, body })), undefined, kho);
      expect(r.body.errors[0].code).toBe("khong_du_quyen");
      expect(ghi.ky).toEqual([]);
    }
  });
  it("chưa cấu hình kho -> 503; mất mạng tới CSDL hay kho -> 503; hết phiên -> 401", async () => {
    expect((await xuLyLamBai("tai-len", than, cfg, "t", gia(() => ({ status: 200, body: true })))).status).toBe(503);
    const roi = (async () => { throw new Error("net"); }) as unknown as typeof fetch;
    expect((await xuLyLamBai("tai-len", than, cfg, "t", roi, undefined, khoGia().kho)).status).toBe(503);
    expect((await xuLyLamBai("tai-len", than, cfg, "t", gia(() => ({ status: 200, body: true })), undefined, khoGia({ loiKy: true }).kho)).status).toBe(503);
    expect((await xuLyLamBai("tai-len", than, cfg, "t", gia(() => ({ status: 401, body: {} })), undefined, khoGia().kho)).status).toBe(401);
  });
});

describe("xuLyLamBai: xac-nhan-tep (máy chủ xem tệp thật rồi mới ghi sổ)", () => {
  const path = `${A}/${Q}/abcdef1234.mp4`;
  const than = (p: string = path, extra = {}) => JSON.stringify({ attempt: A, question: Q, path: p, ...extra });
  const dung = gia(() => ({ status: 200, body: true }));
  it("tệp có thật -> ghi sổ với kích thước + MIME do KHO báo (không tin trình duyệt)", async () => {
    const { kho, ghi } = khoGia({ tep: { size: 1234, mime: "video/webm" } });
    const r = await xuLyLamBai("xac-nhan-tep", than(path, { size: 1, type: "video/mp4" }), cfg, "t", dung, undefined, kho);
    expect(r.body).toEqual({ ok: true, data: { path, size_bytes: 1234 }, errors: [] });
    expect(ghi.so).toEqual([[path, A, { size: 1234, mime: "video/webm" }]]);
  });
  it.each([
    ["đường dẫn của lượt khác", `22222222-2222-4222-8222-222222222222/${Q}/a.mp4`],
    ["đường dẫn câu khác", `${A}/${A}/a.mp4`],
    ["có ..", `${A}/${Q}/../a.mp4`],
    ["thêm cấp", `${A}/${Q}/a/b.mp4`],
    ["không phải chuỗi", 5],
  ])("%s -> 400, không xem kho", async (_t, p) => {
    const { kho, ghi } = khoGia();
    const r = await xuLyLamBai("xac-nhan-tep", JSON.stringify({ attempt: A, question: Q, path: p }), cfg, "t", dung, undefined, kho);
    expect(r.status).toBe(400);
    expect(ghi.xem).toEqual([]);
  });
  it("SQL nói không -> khong_du_quyen, không xem kho, không ghi", async () => {
    const { kho, ghi } = khoGia();
    const r = await xuLyLamBai("xac-nhan-tep", than(), cfg, "t", gia(() => ({ status: 200, body: false })), undefined, kho);
    expect(r.body.errors[0].code).toBe("khong_du_quyen");
    expect(ghi.xem).toEqual([]);
    expect(ghi.so).toEqual([]);
  });
  it.each([
    ["chưa có tệp", null, "tai_len_loi"],
    ["quá 30 MiB", { size: 31_457_281, mime: "video/mp4" }, "media_qua_lon"],
    ["MIME lạ", { size: 10, mime: "text/html" }, "media_khong_hop_le"],
    ["rỗng", { size: 0, mime: "video/mp4" }, "media_khong_hop_le"],
  ])("%s -> %s, không ghi sổ", async (_t, tep, ma) => {
    const { kho, ghi } = khoGia({ tep });
    const r = await xuLyLamBai("xac-nhan-tep", than(), cfg, "t", dung, undefined, kho);
    expect(r.body.errors[0].code).toBe(ma);
    expect(ghi.so).toEqual([]);
  });
  it("kho hay CSDL hỏng -> 503; chưa cấu hình -> 503", async () => {
    expect((await xuLyLamBai("xac-nhan-tep", than(), cfg, "t", dung, undefined, khoGia({ loiXem: true }).kho)).status).toBe(503);
    expect((await xuLyLamBai("xac-nhan-tep", than(), cfg, "t", dung, undefined, khoGia({ loiGhi: true }).kho)).status).toBe(503);
    expect((await xuLyLamBai("xac-nhan-tep", than(), cfg, "t", dung)).status).toBe(503);
  });
});
