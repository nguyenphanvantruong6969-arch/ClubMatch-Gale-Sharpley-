import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { xuLyLamBai } from "../src/lib/lam_bai/api";
import { goSieuDuLieu } from "../src/lib/lam_bai/sieu_du_lieu";

/** Tệp thật rất nhỏ, tạo bằng Pillow và ffmpeg, có vị trí (TP HCM), tên máy "HangMayBiMat" và ghi chú "BIMAT". */
const mau = (e: string) => new Uint8Array(readFileSync(new URL(`./mau_sieu_du_lieu/a.${e}`, import.meta.url)));
const LOAI = [
  ["jpg", "image/jpeg"], ["png", "image/png"], ["webp", "image/webp"], ["heic", "image/heic"],
  ["mp4", "video/mp4"], ["mov", "video/quicktime"], ["webm", "video/webm"],
] as const;
const coBiMat = (d: Uint8Array) => /BIMAT|BiMat|10\.77/.test(Buffer.from(d).toString("latin1"));

describe("AV1: gỡ siêu dữ liệu khỏi tệp bài làm (ASVS 14.2.8)", () => {
  it.each(LOAI)("%s: không còn vị trí, tên máy, ghi chú; gỡ lần hai không đổi gì", (e, mime) => {
    const goc = mau(e);
    expect(coBiMat(goc)).toBe(true);
    const sach = goSieuDuLieu(mime, goc);
    expect(coBiMat(sach)).toBe(false);
    expect(goSieuDuLieu(mime, sach)).toBe(sach);
    // Máy chủ chỉ đọc phần đầu tệp: phần đầu của tệp đã sạch phải được coi là sạch.
    for (let k = 256; k < sach.length; k += 37) {
      const dau = sach.slice(0, k);
      expect(goSieuDuLieu(mime, dau) === dau, `${e} cắt ở ${k}`).toBe(true);
    }
  });

  it("video và HEIC giữ nguyên độ dài (bảng vị trí trong tệp vẫn đúng)", () => {
    for (const [e, mime] of LOAI.filter(([x]) => ["heic", "mp4", "mov", "webm"].includes(x))) expect(goSieuDuLieu(mime, mau(e)).length, e).toBe(mau(e).length);
  });

  it("ảnh chụp dọc giữ hướng xoay (JPEG, WebP), bỏ hết phần EXIF còn lại", () => {
    const huong6 = Buffer.from([0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6]);
    for (const [e, mime] of [["jpg", "image/jpeg"], ["webp", "image/webp"]] as const) expect(Buffer.from(goSieuDuLieu(mime, mau(e))).includes(huong6), e).toBe(true);
  });

  it("JPEG: phần dính sau ảnh (ảnh động) bị bỏ, dữ liệu ảnh giữ nguyên từng byte", () => {
    const goc = Buffer.from(mau("jpg")), sach = Buffer.from(goSieuDuLieu("image/jpeg", mau("jpg")));
    expect(sach.subarray(-2)).toEqual(Buffer.from([0xff, 0xd9]));
    const sof = Buffer.from([0xff, 0xc2]);
    const anh = sach.subarray(sach.indexOf(sof));
    expect(goc.includes(anh)).toBe(true);
  });

  it("MP4: rãnh không phải hình hay tiếng (vd. GPS của máy quay hành động) bị xoá cả dữ liệu trong mdat", () => {
    const be = (x: number) => [x >>> 24, (x >>> 16) & 255, (x >>> 8) & 255, x & 255];
    const chu = (s: string) => [...s].map((c) => c.charCodeAt(0));
    const hop = (loai: string, ...than: number[][]) => { const t = than.flat(); return [...be(t.length + 8), ...chu(loai), ...t]; };
    const mdat = hop("mdat", chu("HINH"), chu("GPS1"), chu("GPS22"));
    const o = 8 + 4;
    const ranh = (loai: string) => hop("trak", hop("mdia", hop("hdlr", be(0), be(0), chu(loai), be(0)), hop("minf", hop("stbl",
      hop("stsz", be(0), be(0), be(2), be(4), be(5)), hop("stsc", be(0), be(1), be(1), be(2), be(1)), hop("stco", be(0), be(1), be(o))))));
    const d = new Uint8Array([...mdat, ...hop("moov", ranh("meta"))]);
    const sach = Buffer.from(goSieuDuLieu("video/mp4", d)).toString("latin1");
    expect(sach).toContain("HINH");
    expect(sach).not.toContain("GPS");
    const hinh = new Uint8Array([...mdat, ...hop("moov", ranh("vide"))]);
    expect(goSieuDuLieu("video/mp4", hinh)).toBe(hinh);
  });

  it("tệp hỏng không làm treo hay ném lỗi", () => {
    let x = 7;
    const ngau = (n: number) => { x = (x * 1103515245 + 12345) % 2147483648; return x % n; };
    for (const [e, mime] of LOAI) for (let k = 0; k < 60; k++) {
      const d = mau(e);
      for (let q = 0; q < 6; q++) d[ngau(d.length)] = ngau(256);
      expect(() => goSieuDuLieu(mime, d)).not.toThrow();
    }
    expect(goSieuDuLieu("image/jpeg", new Uint8Array(0)).length).toBe(0);
  });
});

describe("AV1: máy chủ không nhận tệp còn siêu dữ liệu", () => {
  const A = "11111111-1111-4111-8111-111111111111", Q = "22222222-2222-4222-8222-222222222222", T = "33333333-3333-4333-8333-333333333333";
  const cfg = { url: "https://x.neon.tech/rest/v1" } as Parameters<typeof xuLyLamBai>[2];
  const thu = async (tep: Uint8Array) => {
    const ghiTep = vi.fn(async () => true);
    const kho = { kyTaiLen: async () => ({ token: "t", pathname: "p" }), xemTep: async () => ({ size: tep.length, mime: "image/jpeg" }), dauTep: async () => tep, ghiTep };
    const goi = vi.fn<typeof fetch>(async () => new Response("true", { headers: { "content-type": "application/json" } }));
    const r = await xuLyLamBai("xac-nhan-tep", JSON.stringify({ attempt: A, question: Q, path: `${A}/${Q}/${T}.jpg` }), cfg, "tok", goi, undefined, kho);
    return { r, ghiTep };
  };
  it("còn thì từ chối và không ghi sổ; đã gỡ thì nhận", async () => {
    const ban = await thu(mau("jpg"));
    expect(ban.r.body.errors[0]?.code).toBe("media_khong_hop_le");
    expect(ban.ghiTep).not.toHaveBeenCalled();
    const sach = await thu(goSieuDuLieu("image/jpeg", mau("jpg")));
    expect(sach.r.body).toMatchObject({ ok: true });
    expect(sach.ghiTep).toHaveBeenCalledOnce();
  });
  it("trang làm bài gỡ trước khi tải lên", () => {
    const s = readFileSync("src/components/lam_bai/LamBai.tsx", "utf8");
    expect(s).toContain("goSieuDuLieu(f.type");
    expect(s).toContain("put(u.data.pathname, sach,");
  });
});
