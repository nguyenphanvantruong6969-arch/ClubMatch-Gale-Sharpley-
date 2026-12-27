import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { PDFDocument } from "pdf-lib";
import QRCode from "qrcode";
import { bamMa, chuanHoa, kiemMa, taoMa } from "../src/lib/ma_ca_nhan/ma";
import { chuanBiPhat, docPepper, ghiPhat, taoLo, xepPhieu, type DongPhat, type Phieu } from "../src/lib/ma_ca_nhan/phat";
import { xuLyPhat, type PhuThuoc } from "../src/lib/ma_ca_nhan/xu_ly_phat";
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

const dongCan = (n: number) => dong(n).map((d, i) => ({ ...d, ma_cu: i === 0 ? "00000000-0000-4000-8000-0000000000aa" : null }));

describe("MD3 chuanBiPhat / ghiPhat", () => {
  it("thiếu pepper: chua_cau_hinh, không gọi CSDL", async () => {
    const sql = vi.fn();
    const kq = await chuanBiPhat(sql as never, { orgId: "o", uid: "u", cheDo: "moi" }, {});
    expect(kq.errors[0].code).toBe("chua_cau_hinh");
    expect(sql).not.toHaveBeenCalled();
  });

  it("ghi băm (hex), gợi ý và đúng các mã cũ đã đọc; mã gốc không vào CSDL, không ra console", async () => {
    const goi: unknown[][] = [];
    const sql = vi.fn(async (_t: string, p: unknown[]) => {
      goi.push(p);
      return goi.length === 1
        ? [{ kq: { ok: true, data: dongCan(3), errors: [] } }]
        : [{ kq: { ok: true, data: { so_ma: 3, thu_hoi: 1 }, errors: [] } }];
    });
    const log = vi.spyOn(console, "log");
    const err = vi.spyOn(console, "error");
    const a = { orgId: "o", uid: "u", cheDo: "lop" as const };
    const lo = await chuanBiPhat(sql as never, { ...a, lop: "10A1" }, ENV);
    expect(lo.ok).toBe(true);
    expect(sql).toHaveBeenCalledTimes(1); // bước 1 chưa ghi gì
    const gh = await ghiPhat(sql as never, a, lo.data!);
    expect(gh.data).toEqual({ soMa: 3, thuHoi: 1 });
    const phieu = lo.data!.phieu;
    const [, , cheDo, ids, bam, goiY, cu, phienBan] = goi[1];
    expect(cheDo).toBe("lop");
    expect(ids).toEqual(dong(3).map((d) => d.id));
    expect(bam).toEqual(phieu.map((p) => bamMa(p.ma, PEPPER)));
    expect(goiY).toEqual(phieu.map((p) => chuanHoa(p.ma).slice(-4)));
    expect(cu).toEqual(["00000000-0000-4000-8000-0000000000aa"]);
    expect(phienBan).toBe(1);
    const chuoiCsdl = JSON.stringify(goi);
    for (const p of phieu) {
      expect(chuoiCsdl).not.toContain(chuanHoa(p.ma));
      expect(chuoiCsdl).not.toContain(p.ma);
    }
    expect(log).not.toHaveBeenCalled();
    expect(err).not.toHaveBeenCalled();
  });

  it("lỗi từ CSDL được trả nguyên mã; danh sách rỗng -> khong_co_ai_can_ma; chế độ lạ -> du_lieu_sai", async () => {
    const loi = vi.fn(async () => [{ kq: { ok: false, data: null, errors: [{ code: "khong_du_quyen", params: {} }] } }]);
    expect((await chuanBiPhat(loi as never, { orgId: "o", uid: "u", cheDo: "moi" }, ENV)).errors[0].code).toBe("khong_du_quyen");
    const rong = vi.fn(async () => [{ kq: { ok: true, data: [], errors: [] } }]);
    expect((await chuanBiPhat(rong as never, { orgId: "o", uid: "u", cheDo: "moi" }, ENV)).errors[0].code).toBe("khong_co_ai_can_ma");
    const sql = vi.fn();
    expect((await chuanBiPhat(sql as never, { orgId: "o", uid: "u", cheDo: "xoa" as never }, ENV)).errors[0].code).toBe("du_lieu_sai");
    expect(sql).not.toHaveBeenCalled();
  });
});

describe("MD3 xuLyPhat (route)", () => {
  const SITE = "https://clubmatch.example";
  const ORG = "11111111-1111-4111-8111-111111111111";
  const form = (o: Record<string, string> = {}) => {
    const f = new FormData();
    for (const [k, v] of Object.entries({ locale: "vi", org: "thpt-thu", orgId: ORG, che_do: "moi", ...o })) f.set(k, v);
    return f;
  };
  const req = (origin: string | null, f = form()) =>
    new Request(`${SITE}/api/ma-dang-nhap/phat`, { method: "POST", body: f, headers: origin ? { origin } : {} });
  const deps = (sql: ReturnType<typeof vi.fn>, over: Partial<PhuThuoc> = {}): PhuThuoc => ({
    siteUrl: SITE,
    phien: async () => ({ uid: "22222222-2222-4222-8222-222222222222" }),
    sql: () => sql as never,
    quyen: async () => null,
    phienCu: async () => null,
    nhan: async () => ({ ...NHAN, tenTep: "ma" }),
    tenTruong: async () => "THPT Thử",
    phong: async () => ({ thuong: phong("Regular"), dam: phong("Bold") }),
    env: ENV,
    ...over,
  });
  const sqlOk = () => vi.fn()
    .mockResolvedValueOnce([{ kq: { ok: true, data: dongCan(2), errors: [] } }])
    .mockResolvedValueOnce([{ kq: { ok: true, data: { so_ma: 2, thu_hoi: 1 }, errors: [] } }]);

  // PK1: hỏi quyền bằng token của người gọi trước khi dùng vai máy chủ.
  it("bị từ chối (chưa qua bước hai, không phải quản trị) thì không lời gọi SQL nào", async () => {
    for (const code of ["can_buoc_hai", "khong_du_quyen"]) {
      const sql = sqlOk();
      const r = await xuLyPhat(req(SITE), deps(sql, { quyen: async () => code }));
      expect(r.status).toBe(303);
      expect(sql).not.toHaveBeenCalled();
    }
  });

  it("khác gốc hoặc thiếu Origin -> 403, không chạm CSDL", async () => {
    const sql = sqlOk();
    expect((await xuLyPhat(req("https://evil.example"), deps(sql))).status).toBe(403);
    expect((await xuLyPhat(req(null), deps(sql))).status).toBe(403);
    expect(sql).not.toHaveBeenCalled();
  });

  it("chưa đăng nhập -> quay lại trang với khong_dang_nhap", async () => {
    const r = await xuLyPhat(req(SITE), deps(sqlOk(), { phien: async () => ({ loi: "canDangNhap" as const }) }));
    expect(r.status).toBe(303);
    expect(r.headers.get("location")).toContain("loi=khong_dang_nhap");
  });

  it("uid lấy từ phiên, không từ form; lỗi quyền của CSDL đưa về trang", async () => {
    const sql = vi.fn(async () => [{ kq: { ok: false, data: null, errors: [{ code: "khong_du_quyen", params: {} }] } }]);
    const r = await xuLyPhat(req(SITE, form({ uid: "33333333-3333-4333-8333-333333333333" })), deps(sql));
    expect(r.headers.get("location")).toContain("loi=khong_du_quyen");
    expect((sql.mock.calls[0] as unknown[][])[1][1]).toBe("22222222-2222-4222-8222-222222222222");
  });

  it("thành công: PDF, no-store; ghi SAU khi dựng PDF", async () => {
    const sql = sqlOk();
    const r = await xuLyPhat(req(SITE), deps(sql));
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe("application/pdf");
    expect(r.headers.get("cache-control")).toContain("no-store");
    expect((await PDFDocument.load(new Uint8Array(await r.arrayBuffer()))).getPageCount()).toBeGreaterThan(0);
    expect(sql).toHaveBeenCalledTimes(2);
  });

  it("dựng PDF lỗi (thiếu phông) -> không ghi gì", async () => {
    const sql = sqlOk();
    const r = await xuLyPhat(req(SITE), deps(sql, { phong: async () => { throw new Error("ENOENT"); } }));
    expect(r.headers.get("location")).toContain("loi=loi_chung");
    expect(sql).toHaveBeenCalledTimes(0);
    const sql2 = sqlOk();
    const r2 = await xuLyPhat(req(SITE), deps(sql2, { phong: async () => ({ thuong: new Uint8Array([1, 2, 3]), dam: new Uint8Array([1]) }) }));
    expect(r2.headers.get("location")).toContain("loi=loi_chung");
    expect(sql2).toHaveBeenCalledTimes(1); // chỉ bước đọc
  });

  it("ghi báo thu_lai (bấm hai lần) -> quay lại trang, không trả PDF", async () => {
    const sql = vi.fn()
      .mockResolvedValueOnce([{ kq: { ok: true, data: dongCan(1), errors: [] } }])
      .mockResolvedValueOnce([{ kq: { ok: false, data: null, errors: [{ code: "thu_lai", params: {} }] } }]);
    const r = await xuLyPhat(req(SITE), deps(sql));
    expect(r.status).toBe(303);
    expect(r.headers.get("location")).toContain("loi=thu_lai");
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
  it("route PDF không lưu Blob, không ghi log", () => {
    for (const f of ["src/app/api/ma-dang-nhap/phat/route.ts", "src/lib/ma_ca_nhan/xu_ly_phat.ts", "src/lib/ma_ca_nhan/phat.ts"]) {
      expect(nguon(f)).not.toMatch(/console\.|@vercel\/blob|posthog/i);
    }
  });
  it("phông chữ được kèm vào hàm PDF", () => {
    expect(nguon("next.config.ts")).toContain('"/api/ma-dang-nhap/phat": ["./src/lib/ma_ca_nhan/phong/*.ttf"]');
  });
  it("trang admin không đọc cột ma_bam", () => {
    expect(nguon("src/lib/ma_ca_nhan/du_lieu.ts")).not.toContain("ma_bam");
  });
});
