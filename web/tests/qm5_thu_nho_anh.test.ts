import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import nextConfig from "../next.config";
import { CANH_DAI_TOI_DA, kichThuocThuNho, thuNhoAnh, type MayVe } from "../src/lib/lam_bai/thu_nho_anh";

const tep = (type: string, size = 1000) => new Blob([new Uint8Array(size)], { type });
const may = (rong: number, cao: number, ra: Blob | null) => {
  const dong = vi.fn();
  const m = {
    doc: vi.fn(async () => ({ width: rong, height: cao, close: dong })),
    nen: vi.fn(async () => ra),
  } satisfies MayVe;
  return { m, dong };
};

describe("QM5: ảnh bài nộp được thu nhỏ ngay trên máy học sinh", () => {
  it("cạnh dài nhất còn 2560 điểm, giữ tỉ lệ; ảnh đã nhỏ thì thôi", () => {
    expect(CANH_DAI_TOI_DA).toBe(2560);
    expect(kichThuocThuNho(4000, 3000)).toEqual({ rong: 2560, cao: 1920 });
    expect(kichThuocThuNho(3000, 4000)).toEqual({ rong: 1920, cao: 2560 });
    expect(kichThuocThuNho(2560, 100)).toBeNull();
    expect(kichThuocThuNho(100_000, 10)).toEqual({ rong: 2560, cao: 1 });
  });

  it.each(["image/jpeg", "image/webp"])("%s lớn: dùng bản nhỏ cùng kiểu và giải phóng ảnh đã giải mã", async (type) => {
    const nho = tep(type, 100);
    const { m, dong } = may(4000, 3000, nho);
    expect(await thuNhoAnh(tep(type), m)).toBe(nho);
    expect(m.nen).toHaveBeenCalledWith(expect.anything(), 2560, 1920, type);
    expect(dong).toHaveBeenCalledOnce();
  });

  it.each(["image/png", "image/heic", "image/heif", "video/mp4"])("%s: giữ nguyên, không giải mã", async (type) => {
    const goc = tep(type);
    const { m } = may(4000, 3000, tep(type, 1));
    expect(await thuNhoAnh(goc, m)).toBe(goc);
    expect(m.doc).not.toHaveBeenCalled();
  });

  it("giữ bản gốc khi bản mới không nhỏ hơn, sai kiểu, rỗng hoặc ảnh đã nhỏ", async () => {
    const goc = tep("image/webp");
    for (const [rong, ra] of [[4000, tep("image/webp", 1000)], [4000, tep("image/png", 10)], [4000, null], [800, tep("image/webp", 10)]] as const) {
      expect(await thuNhoAnh(goc, may(rong, 600, ra).m)).toBe(goc);
    }
  });

  it("máy không giải mã được thì gửi bản gốc, không báo lỗi", async () => {
    const goc = tep("image/jpeg");
    expect(await thuNhoAnh(goc, { doc: async () => { throw new Error("het bo nho"); }, nen: async () => null })).toBe(goc);
  });

  it("màn hình làm bài thu nhỏ trước, rồi mới gỡ siêu dữ liệu và tải lên", () => {
    const s = readFileSync("src/components/lam_bai/LamBai.tsx", "utf8");
    expect(s.indexOf("thuNhoAnh(f)")).toBeGreaterThan(0);
    expect(s.indexOf("thuNhoAnh(f)")).toBeLessThan(s.indexOf("goSieuDuLieu(f.type"));
  });

  it("hạt nền hat.png được giữ 7 ngày như biểu tượng", async () => {
    const ds = await nextConfig.headers!();
    const luu = ds.filter((r) => r.source.includes("hat.png")).flatMap((r) => r.headers).filter((h) => h.key === "Cache-Control");
    expect(luu).toEqual([{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }]);
  });
});
