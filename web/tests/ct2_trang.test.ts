import { createElement, type ReactElement } from "react";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { createTranslator } from "next-intl";
import { coGiu } from "../src/i18n/giu_cho";
import { beforeEach, describe, expect, it, vi } from "vitest";
import en from "../messages/en.json";
import viMsg from "../messages/vi.json";
import type { BuocGoiY, GoiYChiTieu as Du } from "@/lib/phan_bo/goi_y_chi_tieu";

vi.mock("@/lib/dong_y/chan", () => ({ chanChuaDongY: async () => {} }));
vi.mock("server-only", () => ({}));
const dich = (locale: string, namespace: string) =>
  createTranslator({ locale, messages: (locale === "vi" ? viMsg : en) as never, namespace: namespace as never, onError: (e: Error) => { throw e; } });
vi.mock("next-intl/server", () => ({
  getMessages: async () => ({}),
  getLocale: async () => ngonNgu,
  getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) => dich(locale, namespace),
}));
let ngonNgu = "vi";
const rpc = vi.fn(async () => ({ ok: true, data: true, errors: [] }));
vi.mock("@/lib/auth/phien", () => ({ layPhien: async () => ({ rest: { rpc }, token: "tok" }) }));
const TERM = "6f1c2a7e-3b4d-4c5e-8f9a-0b1c2d3e4f5a";
let phase = "PUBLISHED";
vi.mock("@/lib/hoc_ky/du_lieu", () => ({
  docOrg: async () => ({ ok: true, data: { id: "o", name: "THPT Thử" }, errors: [] }),
  docHocKy: async () => ({ ok: true, data: { id: TERM, org_id: "o", name: "Học kỳ 1", phase }, errors: [] }),
}));
vi.mock("@/lib/phan_bo/goc", () => ({ gocHamPython: () => "https://web.test" }));
const tinh = vi.fn();
vi.mock("@/lib/phan_bo/chay_goi_y", () => ({ tinhGoiY: tinh }));

const { default: Page } = await import("@/app/[locale]/a/[org]/hoc-ky/[term]/goi-y-chi-tieu/page");
const { thuThayDoi } = await import("@/app/[locale]/a/[org]/hoc-ky/[term]/goi-y-chi-tieu/actions");
const { default: GoiYChiTieu } = await import("@/components/phan_bo/GoiYChiTieu");
const { default: TangCho } = await import("@/components/hoc_ky/TangCho");

/** Số liệu MÔ PHỎNG. */
const clb = (ma: string, ten: string, cho: number, cho_moi: number, nv1 = 40, tu_do = false) =>
  ({ ma, ten, buoi: "Thứ Hai", tu_do, cho, cho_moi, nv1, chua_dap: 12, khong_dat: 3, da_nhan: cho, trong: 0 });
const buoc = (stt: number, k: number, tu_con: number, den_con: number, ket_qua: BuocGoiY["ket_qua"]): BuocGoiY =>
  ({ stt, tu: "CLB003", den: "CLB002", k, tu_con, den_con, ly_do: { tu_trong: 5, tu_nv1: 9, den_chua_dap: 12 }, ket_qua });
const KQ: Du = {
  che_do: "de_xuat", khop: true, so_buoi: 1,
  clb: [clb("CLB001", "Đọc sách", 0, 0, 1, true), clb("CLB002", "Robot", 30, 36), clb("CLB003", "Cờ vua", 30, 24, 9)],
  buoc: [buoc(1, 4, 26, 34, { nv1_doi: 4, ngoai_doi: -1, so_len: 5, so_xuong: 1, nv1: 154, ngoai: 8,
    doi: [{ tu: null, den: "CLB002", nv_truoc: null, nv_sau: 1, huong: "vao", n: 1 }, { tu: "CLB003", den: "CLB002", nv_truoc: 2, nv_sau: 1, huong: "len", n: 4 },
      { tu: "CLB002", den: "CLB003", nv_truoc: 1, nv_sau: 2, huong: "xuong", n: 1 }] }), buoc(2, 2, 24, 36, null)],
  truoc: { tong: 200, nv1: 150, ngoai: 9 }, sau: { tong: 200, nv1: 156, ngoai: 8 }, so_tot_hon: 9, so_kem_hon: 2,
  o_ngoai: [1, null, null, null, null, null, null, null, null],
};
const trang = async (locale: string) => {
  ngonNgu = locale;
  const s = await renderToReadableStream((await Page({ params: Promise.resolve({ org: "thu", term: TERM }) })) as ReactElement);
  return new Response(s).text();
};
const ve = (locale: string, d: Du) => {
  const t = dich(locale, "hocKy.goiYChiTieu");
  return renderToStaticMarkup(createElement(GoiYChiTieu, { d, g: coGiu(t).long, thu: thuThayDoi, an: { locale, term: TERM } }));
};
const G = viMsg.hocKy.goiYChiTieu;

describe("CT2 trang Gợi ý chỉ tiêu", () => {
  beforeEach(() => { phase = "PUBLISHED"; tinh.mockReset(); tinh.mockResolvedValue({ ok: true, data: KQ, errors: [] }); });
  it("khung trang và câu chờ gửi trước, kết quả gửi sau", async () => {
    tinh.mockImplementation(async () => { await new Promise((r) => setTimeout(r, 30)); return { ok: true, data: KQ, errors: [] }; });
    const h = await trang("vi");
    expect(h.indexOf(G.dangTinh)).toBeGreaterThan(0);
    expect(h.indexOf("Chuyển 6 chỗ từ 1 câu lạc bộ")).toBeGreaterThan(h.indexOf(G.dangTinh));
  });
  it("trước công bố: không gọi động cơ; lỗi hiện bằng lời", async () => {
    phase = "ALLOCATED";
    expect(await trang("vi")).toContain(G.chuaCongBo);
    expect(tinh).not.toHaveBeenCalled();
    phase = "PUBLISHED";
    tinh.mockResolvedValue({ ok: false, data: null, errors: [{ code: "khong_tim_thay", params: {} }] });
    expect(await trang("vi")).toContain(G.khongCoGoi);
  });
  it.each(["vi", "en"])("%s: đủ năm khung của kiosk, không có CLB tự do, đúng một nút chính", (locale) => {
    const h = ve(locale, KQ);
    for (const id of ["gy-kn", "gy-buoc", "gy-thu", "gy-thieu", "gy-bang"]) expect(h).toContain(`id="${id}"`);
    for (const s of ["36 (+6)", "24 (−6)"]) expect(h).toContain(s);
    // NM2: mỗi bước một hàng, tên và số chỗ trước rồi sau của cả hai bên.
    const chu = h.replace(/<span class="visually-hidden">[^<]*(<chu-n[^>]*>[^<]*<\/chu-n>)?[^<]*<\/span>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(chu).toMatch(/Cờ vua 30 → 26 .{0,20}Robot 30 → 34/);
    expect(h).not.toContain("Đọc sách");
    expect(h.match(/btn-primary/g)).toHaveLength(1);
    expect(decodeURIComponent(/href="data:text\/csv;charset=utf-8,([^"]+)"/.exec(h)![1])).toContain("Robot,Thứ Hai,30,36,40,12,3,0");
  });
  it("số ô xanh nhiều hơn mức giảm thì nói rõ có lượt khác bị mất chỗ", () => {
    expect(ve("vi", KQ)).not.toContain("lại không còn vào được");
    expect(ve("vi", { ...KQ, sau: { ...KQ.sau, ngoai: 9 } })).toContain("Có 1 học sinh khác đang ở câu lạc bộ đã chọn nhưng sẽ không còn vào được.");
  });
  it("bước không xếp riêng thì nói rõ; không có gợi ý thì bỏ khung từng bước", () => {
    expect(ve("vi", KQ)).toContain(G.khongTinhRieng);
    const h = ve("vi", { ...KQ, buoc: [], sau: KQ.truoc, so_tot_hon: 0, so_kem_hon: 0 });
    expect(h).toContain(G.knKhong);
    expect(h).not.toContain('id="gy-buoc"');
  });
});

describe("CT2 tự thử một thay đổi", () => {
  const goi = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries({ locale: "vi", term: TERM, ...o })) f.set(k, v); return thuThayDoi(null, f); };
  beforeEach(() => tinh.mockReset());
  it("đầu vào sai không gọi động cơ; lỗi của động cơ ra lời", async () => {
    expect((await goi({ tu: "CLB003", den: "CLB003", k: "1" })).loi).toBe(viMsg.hocKy.loi.ct1_buoc_khong_hop_le);
    expect(tinh).not.toHaveBeenCalled();
    tinh.mockResolvedValue({ ok: false, data: null, errors: [{ code: "ct1_cap_qua_thap", params: { clb: "CLB003", cap_moi: 2, toi_thieu: 8 } }] });
    expect((await goi({ tu: "CLB003", den: "CLB002", k: "28" })).loi).toContain("ít nhất 8 chỗ");
    expect(tinh).toHaveBeenCalledWith(expect.anything(), TERM, "https://web.test", { tu: "CLB003", den: "CLB002", k: 28 });
  });
  it("trả câu kết quả và bảng đổi chỗ đã gộp", async () => {
    tinh.mockResolvedValue({ ok: true, data: { ...KQ, buoc: [KQ.buoc[0]] }, errors: [] });
    const r = await goi({ tu: "CLB003", den: "CLB002", k: "4" });
    expect(r.cau).toContain("Khi chuyển 4 chỗ từ Cờ vua sang Robot");
    expect(r.dong).toContainEqual({ truoc: "Cờ vua", sau: "Robot", thayDoi: "Lên nguyện vọng 1", tot: true, n: 4 });
    expect(r.dong?.[0]).toMatchObject({ truoc: G.ngoaiDs, sau: "Robot" });
  });
});

describe("CT2 ô tăng chỗ", () => {
  it("có số đếm hoặc báo chưa có; ô nhập bắt đầu từ số chỗ hiện tại + 1", async () => {
    const p = { locale: "vi", action: async () => {}, an: { org: "thu" }, id: TERM, ten: "Robot", cho: 20 };
    const h = renderToStaticMarkup(await TangCho({ ...p, nhuCau: { club_id: TERM, nv1: 31, chon: 58 } }));
    expect(h).toContain("31 học sinh chọn đầu tiên, 58 đã chọn, 20 chỗ.");
    expect(h).toContain('min="21"');
    expect(renderToStaticMarkup(await TangCho(p))).toContain("Chưa lấy được số học sinh");
  });
});
