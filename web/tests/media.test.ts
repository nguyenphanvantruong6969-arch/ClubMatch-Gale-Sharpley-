import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const blob = vi.hoisted(() => ({
  head: vi.fn(), get: vi.fn(), token: vi.fn(),
  NotFound: class BlobNotFoundError extends Error {},
}));
vi.mock("@vercel/blob", () => ({ head: blob.head, get: blob.get, BlobNotFoundError: blob.NotFound }));
vi.mock("@vercel/blob/client", () => ({ generateClientTokenFromReadWriteToken: blob.token }));
const db = vi.hoisted(() => ({ calls: [] as [string, unknown[]][] }));
vi.mock("@/lib/db/admin", () => ({
  sqlDichVu: (env: Record<string, string | undefined>) => {
    if (!env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
    return async (text: string, params: unknown[]) => { db.calls.push([text, params]); return text.includes("media_xac_nhan") ? [{ duoc: true }] : []; };
  },
}));

import { khoMedia } from "../src/lib/media/kho";
import { phucVuMedia, urlMedia } from "../src/lib/media/phuc_vu";

const A = "11111111-1111-4111-8111-111111111111";
const Q = "22222222-2222-4222-8222-222222222222";
const PATH = `${A}/${Q}/abcdef1234.mp4`;
const ENV = { BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_store1_SECRET", DATABASE_URL: "postgresql://u:p@h/db" };
const cfg = { url: "https://x.neon.tech/neondb" };

beforeEach(() => { blob.head.mockReset(); blob.get.mockReset(); blob.token.mockReset(); db.calls = []; });

describe("khoMedia", () => {
  it("thiếu khoá đọc-ghi hay chuỗi nối CSDL thì null (route trả 503)", () => {
    expect(khoMedia({})).toBeNull();
    expect(khoMedia({ ...ENV, BLOB_READ_WRITE_TOKEN: "sai-dang" })).toBeNull();
    expect(khoMedia({ BLOB_READ_WRITE_TOKEN: ENV.BLOB_READ_WRITE_TOKEN })).toBeNull();
  });
  it("token tải lên chỉ cho đúng đường dẫn, đúng MIME, 30 MiB, 10 phút, không ghi đè, không thêm hậu tố", async () => {
    blob.token.mockResolvedValue("vercel_blob_client_x");
    const t0 = Date.now();
    const k = await khoMedia(ENV)!.kyTaiLen(PATH, "video/mp4");
    expect(k).toEqual({ token: "vercel_blob_client_x", pathname: `challenge-media/${PATH}` });
    const o = blob.token.mock.calls[0][0];
    expect(o).toMatchObject({ token: ENV.BLOB_READ_WRITE_TOKEN, pathname: `challenge-media/${PATH}`, allowedContentTypes: ["video/mp4"],
      maximumSizeInBytes: 31_457_280, addRandomSuffix: false, allowOverwrite: false });
    expect(o.validUntil - t0).toBeGreaterThan(9 * 60_000);
    expect(o.validUntil - t0).toBeLessThanOrEqual(10 * 60_000 + 1000);
  });
  it("xemTep: kích thước + MIME do kho báo; chưa có tệp -> null; lỗi khác ném ra", async () => {
    const kho = khoMedia(ENV)!;
    blob.head.mockResolvedValueOnce({ size: 99, contentType: "image/png" });
    expect(await kho.xemTep(PATH)).toEqual({ size: 99, mime: "image/png" });
    expect(blob.head.mock.calls[0]).toEqual([`challenge-media/${PATH}`, { token: ENV.BLOB_READ_WRITE_TOKEN, abortSignal: expect.any(AbortSignal) }]);
    blob.head.mockRejectedValueOnce(new blob.NotFound("x"));
    expect(await kho.xemTep(PATH)).toBeNull();
    blob.head.mockRejectedValueOnce(new Error("mạng"));
    await expect(kho.xemTep(PATH)).rejects.toThrow("mạng");
  });
  it("ghiTep: một lời gọi có tham số tới hàm kiểm và ghi (không ghi đè dòng đã có: ràng buộc trong hàm)", async () => {
    await khoMedia(ENV)!.ghiTep(PATH, A, { size: 5, mime: "video/mp4" });
    expect(db.calls).toHaveLength(1);
    expect(db.calls[0][0]).toContain("public.media_xac_nhan($1, $2::uuid, $3, $4)");
    expect(db.calls[0][1]).toEqual([PATH, A, 5, "video/mp4"]);
  });
  it("docTep: đọc riêng tư, không qua bộ nhớ đệm, chuyển tiếp khoảng byte", async () => {
    const s = new ReadableStream();
    blob.get.mockResolvedValueOnce({ statusCode: 200, stream: s, headers: new Headers({ "content-range": "bytes 0-9/100" }), blob: { size: 10, contentType: "video/mp4" } });
    const t = await khoMedia(ENV)!.docTep(PATH, "bytes=0-9");
    expect(t).toEqual({ stream: s, size: 10, mime: "video/mp4", contentRange: "bytes 0-9/100" });
    expect(blob.get.mock.calls[0]).toEqual([`challenge-media/${PATH}`, { access: "private", token: ENV.BLOB_READ_WRITE_TOKEN, useCache: false, headers: { range: "bytes=0-9" } }]);
    blob.get.mockResolvedValueOnce(null);
    expect(await khoMedia(ENV)!.docTep(PATH)).toBeNull();
  });
});

describe("urlMedia", () => {
  it("chỉ đường dẫn đúng dạng mới thành URL nội bộ", () => {
    expect(urlMedia(PATH)).toBe(`/api/media/${PATH}`);
    for (const d of ["../etc/passwd", `${A}/${A}/../x`, "abc", `${A}/${A}/a b.mp4`, `https://x/${PATH}`]) expect(urlMedia(d)).toBeNull();
  });
});

describe("phucVuMedia", () => {
  const manh = PATH.split("/");
  const quyen = (body: unknown, status = 200, ghi: string[] = []) => (async (url: string, init: RequestInit) => {
    ghi.push(`${url} ${(init.headers as Record<string, string>).Authorization} ${init.body}`);
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  const kho = (tep: unknown = { stream: new ReadableStream(), size: 10, mime: "video/mp4", contentRange: null }) => {
    const goi: unknown[] = [];
    return { goi, kho: { docTep: async (p: string, k?: string | null) => { goi.push([p, k]); return tep as never; } } };
  };
  it("hỏi media_read_ok bằng token người xem rồi mới đọc; tiêu đề chặn lộ/đoán kiểu", async () => {
    const ghi: string[] = [];
    const k = kho();
    const r = await phucVuMedia(manh, cfg, "tok", k.kho, quyen(true, 200, ghi));
    expect(ghi).toEqual([`https://x.neon.tech/neondb/rest/v1/rpc/media_read_ok Bearer tok {"p_name":"${PATH}"}`]);
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe("video/mp4");
    expect(r.headers.get("cache-control")).toBe("private, no-store");
    expect(r.headers.get("x-content-type-options")).toBe("nosniff");
    expect(r.headers.get("content-security-policy")).toContain("sandbox");
    expect(r.headers.get("accept-ranges")).toBe("bytes");
  });
  it("không có quyền hay không có tệp đều 404 (không lộ tệp nào tồn tại)", async () => {
    for (const b of [false, null, { ok: false, data: null, errors: [{ code: "x", params: {} }] }]) {
      const k = kho();
      expect((await phucVuMedia(manh, cfg, "tok", k.kho, quyen(b))).status).toBe(404);
      expect(k.goi).toEqual([]);
    }
    expect((await phucVuMedia(manh, cfg, "tok", kho(null).kho, quyen(true))).status).toBe(404);
  });
  it("đường dẫn sai dạng -> 404 không gọi gì; chưa đăng nhập -> 401; chưa cấu hình / kho hỏng -> 503", async () => {
    const khong = (async () => { throw new Error("không gọi"); }) as unknown as typeof fetch;
    for (const m of [["..", "x", "y"], [A, Q], [A, Q, "a b.mp4"], [A, Q, "a.mp4", "x"]]) expect((await phucVuMedia(m, cfg, "tok", kho().kho, khong)).status).toBe(404);
    expect((await phucVuMedia(manh, cfg, null, kho().kho, khong)).status).toBe(401);
    expect((await phucVuMedia(manh, null, "tok", kho().kho, khong)).status).toBe(503);
    expect((await phucVuMedia(manh, cfg, "tok", null, khong)).status).toBe(503);
    const hong = { docTep: async () => { throw new Error("kho"); } };
    expect((await phucVuMedia(manh, cfg, "tok", hong, quyen(true))).status).toBe(503);
  });
  it("khoảng byte hợp lệ chuyển tiếp và trả 206; khoảng lạ bị bỏ qua; MIME lạ thành octet-stream", async () => {
    const k = kho({ stream: new ReadableStream(), size: 10, mime: "video/mp4", contentRange: "bytes 0-9/100" });
    const r = await phucVuMedia(manh, cfg, "tok", k.kho, quyen(true), "bytes=0-9");
    expect(r.status).toBe(206);
    expect(r.headers.get("content-range")).toBe("bytes 0-9/100");
    expect(k.goi).toEqual([[PATH, "bytes=0-9"]]);
    const k2 = kho({ stream: new ReadableStream(), size: 10, mime: "text/html", contentRange: null });
    const r2 = await phucVuMedia(manh, cfg, "tok", k2.kho, quyen(true), "bytes=0-1,5-9");
    expect(k2.goi).toEqual([[PATH, null]]);
    expect(r2.status).toBe(200);
    expect(r2.headers.get("content-type")).toBe("application/octet-stream");
  });
});
