import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { PDFDocument } from "pdf-lib";
import QRCode from "qrcode";
import { bamMa, chuanHoa, kiemMa, taoMa } from "../src/lib/ma_ca_nhan/ma";
import { docPepper, phatMa, taoLo, xepPhieu, type DongPhat, type Phieu } from "../src/lib/ma_ca_nhan/phat";
import { duongQr, nhomTheoLop, taoPhieuPdf, type NhanPhieu } from "../src/lib/ma_ca_nhan/phieu_pdf";

const PEPPER = "p".repeat(40);
const ENV = { MA_DANG_NHAP_PEPPER: PEPPER };
const NHAN: NhanPhieu = {
  tieuDe: "Mã đăng nhập ClubMatch", lop: "Lớp", maHs: "Mã HS", giaoVien: "Giáo viên", khongLop: "Chưa có lớp",
  huongDan: "Vào {url}, gõ mã hoặc quét QR.", giuKin: "Giữ kín mã này. Mất mã: báo thầy cô quản trị để cấp lại.", trang: "Trang {n}",
};
const phong = (t: string) => new Uint8Array(readFileSync(`src/lib/ma_ca_nhan/phong/BeVietnamPro-${t}.ttf`));

const dong = (n: number, lop = (i: number) => `10A${(i % 20) + 1}`): DongPhat[] =>
  Array.from({ length: n }, (_, i) => ({ id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`, ten: `Nguyễn Văn Ấn ${i}`, lop: lop(i), ma_hs: `HS${i}`, vai: "student" }));

describe("MD3 docPepper", () => {
  it("thiếu hoặc ngắn hơn 32 ký tự -> null; phiên bản mặc định 1", () => {
    expect(docPepper({})).toBeNull();
    expect(docPepper({ MA_DANG_NHAP_PEPPER: "x".repeat(31) })).toBeNull();
    expect(docPepper(ENV)).toEqual({ pepper: PEPPER, phienBan: 1 });
    expect(docPepper({ ...ENV, MA_DANG_NHAP_PEPPER_PHIEN_BAN: "0" })).toBeNull();
    expect(docPepper({ ...ENV, MA_DANG_NHAP_PEPPER_PHIEN_BAN: "2" })?.phienBan).toBe(2);
  });
});

describe("MD3 taoLo", () => {
  it("mỗi dòng một mã hợp lệ, băm đúng, gợi ý = 4 ký tự cuối, không trùng trong lô", () => {
    const lo = taoLo(dong(500), PEPPER);
    expect(new Set(lo.phieu.map((p) => p.ma)).size).toBe(500);
    lo.phieu.forEach((p, i) => {
      expect(kiemMa(p.ma).ok).toBe(true);
      expect(p.ma).toMatch(/^[0-9A-Z]{4}(-[0-9A-Z]{4}){3}$/);
      expect(lo.bam[i]).toBe(bamMa(p.ma, PEPPER));
      expect(lo.goiY[i]).toBe(chuanHoa(p.ma).slice(-4));
    });
  });
  it("nguồn trả mã trùng thì sinh lại", () => {
    const a = taoMa();
    const b = taoMa();
    const seq = [a, a, a, b];
    const lo = taoLo(dong(2), PEPPER, () => seq.shift()!);
    expect(lo.phieu.map((p) => chuanHoa(p.ma))).toEqual([a, b]);
  });
});

describe("MD3 phatMa", () => {
  it("thiếu pepper: chua_cau_hinh, không gọi CSDL", async () => {
    const sql = vi.fn();
    const kq = await phatMa(sql as never, { orgId: "o", uid: "u", cheDo: "moi" }, {});
    expect(kq.errors[0].code).toBe("chua_cau_hinh");
    expect(sql).not.toHaveBeenCalled();
  });

  it("ghi băm (hex) và gợi ý; mã gốc chỉ có trong phiếu trả về, không vào CSDL, không ra console", async () => {
    const goi: unknown[][] = [];
    const sql = vi.fn(async (_t: string, p: unknown[]) => {
      goi.push(p);
      return goi.length === 1
        ? [{ kq: { ok: true, data: dong(3), errors: [] } }]
        : [{ kq: { ok: true, data: { so_ma: 3, thu_hoi: 0 }, errors: [] } }];
    });
    const log = vi.spyOn(console, "log");
    const err = vi.spyOn(console, "error");
    const kq = await phatMa(sql as never, { orgId: "o", uid: "u", cheDo: "moi" }, ENV);
    expect(kq.ok).toBe(true);
    const phieu = kq.data!.phieu;
    const [, , cheDo, ids, bam, goiY, phienBan] = goi[1];
    expect(cheDo).toBe("moi");
    expect(ids).toEqual(dong(3).map((d) => d.id));
    expect(bam).toEqual(phieu.map((p) => bamMa(p.ma, PEPPER)));
    expect(goiY).toEqual(phieu.map((p) => chuanHoa(p.ma).slice(-4)));
    expect(phienBan).toBe(1);
    const chuoiCsdl = JSON.stringify(goi);
    for (const p of phieu) {
      expect(chuoiCsdl).not.toContain(chuanHoa(p.ma));
      expect(chuoiCsdl).not.toContain(p.ma);
    }
    expect(log).not.toHaveBeenCalled();
    expect(err).not.toHaveBeenCalled();
  });

  it("lỗi từ CSDL được trả nguyên mã; danh sách rỗng -> khong_co_ai_can_ma", async () => {
    const loi = vi.fn(async () => [{ kq: { ok: false, data: null, errors: [{ code: "khong_du_quyen", params: {} }] } }]);
    expect((await phatMa(loi as never, { orgId: "o", uid: "u", cheDo: "moi" }, ENV)).errors[0].code).toBe("khong_du_quyen");
    const rong = vi.fn(async () => [{ kq: { ok: true, data: [], errors: [] } }]);
    expect((await phatMa(rong as never, { orgId: "o", uid: "u", cheDo: "moi" }, ENV)).errors[0].code).toBe("khong_co_ai_can_ma");
    expect(rong).toHaveBeenCalledTimes(1);
    const thuLai = vi.fn()
      .mockResolvedValueOnce([{ kq: { ok: true, data: dong(1), errors: [] } }])
      .mockResolvedValueOnce([{ kq: { ok: false, data: null, errors: [{ code: "thu_lai", params: {} }] } }]);
    expect((await phatMa(thuLai as never, { orgId: "o", uid: "u", cheDo: "moi" }, ENV)).errors[0].code).toBe("thu_lai");
  });

  it("chế độ lạ -> du_lieu_sai", async () => {
    const sql = vi.fn();
    expect((await phatMa(sql as never, { orgId: "o", uid: "u", cheDo: "xoa" as never }, ENV)).errors[0].code).toBe("du_lieu_sai");
    expect(sql).not.toHaveBeenCalled();
  });
});

describe("MD3 xếp và nhóm phiếu", () => {
  const p = (ten: string, lop: string | null, vai: Phieu["vai"] = "student"): Phieu => ({ ten, lop, vai, ma_hs: null, ma: "x" });
  it("giáo viên trước, lớp theo số tự nhiên, rồi tên tiếng Việt", () => {
    const x = xepPhieu([p("Bình", "10A10"), p("An", "10A2"), p("Cô Hoa", null, "teacher"), p("Ánh", "10A2"), p("Chi", null)]);
    expect(x.map((y) => y.ten)).toEqual(["Cô Hoa", "An", "Ánh", "Bình", "Chi"]);
    expect(nhomTheoLop(x, NHAN).map((g) => [g.ten, g.phieu.length])).toEqual([["Giáo viên", 1], ["10A2", 2], ["10A10", 1], ["Chưa có lớp", 1]]);
  });
});

describe("MD3 QR", () => {
  it("đường vẽ phủ đúng số ô tối của mã QR", () => {
    const url = "https://clubmatch.example/vao#ma=K7QM-3XPD-9RTA-WF2C";
    const { canh, path } = duongQr(url);
    const qr = QRCode.create(url, { errorCorrectionLevel: "M" });
    expect(canh).toBe(qr.modules.size);
    const toi = Array.from(qr.modules.data).filter(Boolean).length;
    const phu = [...path.matchAll(/h(\d+)v1/g)].reduce((s, m) => s + Number(m[1]), 0);
    expect(phu).toBe(toi);
  });
});

describe("MD3 PDF phiếu", () => {
  it("800 phiếu (20 lớp) < 10 s, mỗi lớp trang riêng, 8 phiếu/trang", async () => {
    const lo = taoLo(dong(800), PEPPER);
    const phieu = xepPhieu(lo.phieu);
    const t0 = performance.now();
    const pdf = await taoPhieuPdf(phieu, { tenTruong: "THPT Thử", urlVao: "https://clubmatch.example/vao", nhan: NHAN, phongThuong: phong("Regular"), phongDam: phong("Bold") });
    const ms = performance.now() - t0;
    expect(ms).toBeLessThan(10_000);
    const doc = await PDFDocument.load(pdf);
    expect(doc.getPageCount()).toBe(20 * Math.ceil(40 / 8));
    expect(pdf.byteLength).toBeLessThan(8 * 1024 * 1024);
  }, 30_000);

  it("danh sách rỗng vẫn ra một trang hợp lệ", async () => {
    const pdf = await taoPhieuPdf([], { tenTruong: "T", urlVao: "https://x/vao", nhan: NHAN, phongThuong: phong("Regular"), phongDam: phong("Bold") });
    expect((await PDFDocument.load(pdf)).getPageCount()).toBe(1);
  });
});

describe("MD3 tình trạng mã (trang admin)", () => {
  it("đếm người có mã hiệu lực, bỏ mã của dòng không còn trong danh sách, lớp xếp tự nhiên", async () => {
    const { tomTat } = await import("../src/lib/ma_ca_nhan/du_lieu");
    const r = [{ id: "a", class_name: "10A10" }, { id: "b", class_name: "10A2" }, { id: "c", class_name: null }, { id: "d", class_name: "10A2" }];
    expect(tomTat(r, [{ roster_id: "a" }, { roster_id: "x" }, { roster_id: "a" }])).toEqual({ tong: 4, coMa: 1, lop: ["10A2", "10A10"] });
  });
});

describe("MD3 route và bố cục", () => {
  const nguon = (p: string) => readFileSync(p, "utf8");
  it("route PDF kiểm cùng gốc, không lưu Blob, không ghi log, không cache", () => {
    const s = nguon("src/app/api/ma-dang-nhap/phat/route.ts");
    expect(s).toContain("cungGoc(req)");
    expect(s).toContain("no-store");
    expect(s).not.toMatch(/console\.|@vercel\/blob|posthog/i);
  });
  it("phông chữ được kèm vào hàm PDF", () => {
    expect(nguon("next.config.ts")).toContain('"/api/ma-dang-nhap/phat": ["./src/lib/ma_ca_nhan/phong/*.ttf"]');
  });
  it("trang admin không đọc cột ma_bam", () => {
    expect(nguon("src/lib/ma_ca_nhan/du_lieu.ts")).not.toContain("ma_bam");
  });
});
