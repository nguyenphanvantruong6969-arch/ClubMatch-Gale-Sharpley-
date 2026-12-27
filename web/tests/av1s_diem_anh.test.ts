import { describe, expect, it } from "vitest";
import { anhQuaLon, SO_BYTE_DOC_ANH, soDiemAnh } from "../src/lib/lam_bai/kich_thuoc_anh";

const chu = (s: string) => [...s].map((c) => c.charCodeAt(0));
const be = (x: number, n: number) => Array.from({ length: n }, (_, i) => (x >>> (8 * (n - 1 - i))) & 255);
const le = (x: number, n: number) => be(x, n).reverse();
const b = (...x: number[][]) => new Uint8Array(x.flat());

const png = (w: number, h: number) => b([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], be(13, 4), chu("IHDR"), be(w, 4), be(h, 4), [8, 6, 0, 0, 0]);
// SOI, một đoạn APP1 (chỗ chứa EXIF), rồi SOF2.
const jpeg = (w: number, h: number) => b([0xff, 0xd8, 0xff, 0xe1], be(10, 2), chu("Exif\0\0xx"), [0xff, 0xff, 0xc2], be(17, 2), [8], be(h, 2), be(w, 2), [3, 0, 0, 0, 0]);
const webpX = (w: number, h: number) => b(chu("RIFF"), le(100, 4), chu("WEBPVP8X"), le(10, 4), [0, 0, 0, 0], le(w - 1, 3), le(h - 1, 3));
const webpL = (w: number, h: number) => b(chu("RIFF"), le(100, 4), chu("WEBPVP8L"), le(10, 4), [0x2f], le((w - 1) | ((h - 1) << 14), 4), [0, 0, 0, 0, 0]);
const webp = (w: number, h: number) => b(chu("RIFF"), le(100, 4), chu("WEBPVP8 "), le(20, 4), [0, 0, 0, 0x9d, 0x01, 0x2a], le(w, 2), le(h, 2));
const heic = (...k: [number, number][]) => b(be(24, 4), chu("ftypheic"), be(0, 4), ...k.map(([w, h]) => [...be(20, 4), ...chu("ispe"), ...be(0, 4), ...be(w, 4), ...be(h, 4)]));

describe("AV1: ảnh quá nhiều điểm ảnh bị từ chối (ASVS 5.2.6)", () => {
  it.each([
    ["image/png", png], ["image/jpeg", jpeg], ["image/webp", webpX], ["image/webp", webpL], ["image/webp", webp],
  ] as const)("%s đọc đúng kích thước", (mime, f) => {
    expect(soDiemAnh(mime, f(4000, 3000))).toBe(12_000_000);
    expect(anhQuaLon(mime, f(4000, 3000))).toBe(false);
    expect(anhQuaLon(mime, f(16000, 12000))).toBe(true);
  });

  it("HEIC: lấy hộp ispe lớn nhất (ảnh thu nhỏ đứng trước không che được)", () => {
    expect(soDiemAnh("image/heic", heic([320, 240], [20000, 20000]))).toBe(400_000_000);
    expect(anhQuaLon("image/heif", heic([4032, 3024]))).toBe(false);
  });

  it("không đọc được kích thước thì từ chối, dù tệp nhỏ hay lớn, với mọi loại ảnh", () => {
    for (const mime of ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]) {
      expect(anhQuaLon(mime, b([0xff, 0xd8, 0xff])), mime).toBe(true);
      expect(anhQuaLon(mime, new Uint8Array(SO_BYTE_DOC_ANH)), mime).toBe(true);
    }
    // JPEG nhỏ có rác đứng trước khung SOF: bộ đọc dừng ở đó, trình giải mã dễ tính thì không.
    const rac = b([0xff, 0xd8], [0x00, 0x11, 0x22], [...jpeg(16000, 12000)].slice(2));
    expect(anhQuaLon("image/jpeg", rac)).toBe(true);
    expect(anhQuaLon("video/mp4", new Uint8Array(16))).toBe(false);
  });
});
