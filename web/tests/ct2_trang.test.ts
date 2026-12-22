import { writeFileSync } from "node:fs";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTranslator } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import en from "../messages/en.json";
import viMsg from "../messages/vi.json";
import type { GoiYChiTieu } from "@/lib/phan_bo/goi_y_chi_tieu";

vi.mock("server-only", () => ({}));
vi.mock("next-intl/server", () => ({
  setRequestLocale: () => {},
  getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) =>
    createTranslator({ locale, messages: (locale === "vi" ? viMsg : en) as never, namespace: namespace as never, onError: (e: Error) => { throw e; } }),
}));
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
const { default: TangCho } = await import("@/components/hoc_ky/TangCho");

/** Số liệu MÔ PHỎNG. */
const clb = (ma: string, ten: string, cho: number, cho_moi: number, tu_do = false) =>
  ({ ma, ten, buoi: "Thứ Hai", tu_do, cho, cho_moi, nv1: 40, chua_dap: 12, khong_dat: 3, da_nhan: cho, trong: 0 });
const KQ: GoiYChiTieu = {
  che_do: "de_xuat", khop: true, clb: [clb("CLB001", "Đọc sách", 0, 0, true), clb("CLB002", "Robot", 30, 36), clb("CLB003", "Cờ vua", 30, 24)],
  buoc: [{ stt: 1, tu: "CLB003", den: "CLB002", k: 4, tu_con: 26, den_con: 34, ket_qua: { nv1_doi: 4, ngoai_doi: 0, so_len: 6, so_xuong: 1 } },
    { stt: 2, tu: "CLB003", den: "CLB002", k: 2, tu_con: 24, den_con: 36, ket_qua: null }],
  truoc: { tong: 200, nv1: 150, ngoai: 9 }, sau: { tong: 200, nv1: 156, ngoai: 8 }, so_tot_hon: 9, so_kem_hon: 2,
};
const ve = async (locale: string, sp: Record<string, string>) =>
  renderToStaticMarkup((await Page({ params: Promise.resolve({ locale, org: "thu", term: TERM }), searchParams: Promise.resolve(sp) })) as ReactElement);

describe("CT2 trang Gợi ý chỉ tiêu", () => {
  beforeEach(() => { phase = "PUBLISHED"; tinh.mockReset(); tinh.mockResolvedValue({ ok: true, data: KQ, errors: [] }); });
  it("mở trang chỉ có nút tính; trước công bố thì không có cả nút", async () => {
    expect(await ve("vi", {})).toContain(viMsg.hocKy.goiYChiTieu.tinhNut);
    phase = "ALLOCATED";
    const h = await ve("vi", { tinh: "1" });
    expect(h).toContain(viMsg.hocKy.goiYChiTieu.chuaCongBo);
    expect(h).not.toContain(viMsg.hocKy.goiYChiTieu.tinhNut);
    expect(tinh).not.toHaveBeenCalled();
  });
  it.each(["vi", "en"])("%s: hiện trước/sau, từng bước, không có CLB tự do và không có form ghi", async (locale) => {
    const h = await ve(locale, { tinh: "1" });
    for (const s of ["150", "156", "Robot", "36 (+6)", "24 (−6)", "+4"]) expect(h).toContain(s);
    expect(h).not.toContain("Đọc sách");
    expect(h).not.toMatch(/method="post"/i);
    if (locale === "vi" && process.env.CT2_HTML) writeFileSync(process.env.CT2_HTML, h);
  });
  it("lỗi của thay đổi đang thử hiện bằng lời; đầu vào sai không gọi động cơ", async () => {
    tinh.mockResolvedValue({ ok: false, data: null, errors: [{ code: "ct1_cap_qua_thap", params: { clb: "CLB003", cap_moi: 2, toi_thieu: 8 } }] });
    expect(await ve("vi", { tu: "CLB003", den: "CLB002", k: "28" })).toContain("ít nhất 8 chỗ");
    expect(tinh).toHaveBeenCalledWith(expect.anything(), TERM, "https://web.test", { tu: "CLB003", den: "CLB002", k: 28 });
    tinh.mockClear();
    expect(await ve("vi", { tu: "CLB003", den: "CLB003", k: "1" })).toContain(viMsg.hocKy.loi.ct1_buoc_khong_hop_le);
    expect(tinh).not.toHaveBeenCalled();
  });
});

describe("CT2 ô tăng chỗ", () => {
  it("có số đếm hoặc báo chưa có; ô nhập bắt đầu từ số chỗ hiện tại + 1", async () => {
    const p = { locale: "vi", action: async () => {}, an: { org: "thu" }, id: TERM, ten: "Robot", cho: 20 };
    const h = renderToStaticMarkup(await TangCho({ ...p, nhuCau: { club_id: TERM, nv1: 31, chon: 58 } }));
    expect(h).toContain("31 học sinh chọn đầu tiên, 58 học sinh có chọn, đang có 20 chỗ");
    expect(h).toContain('min="21"');
    expect(renderToStaticMarkup(await TangCho(p))).toContain("Chưa lấy được số học sinh");
  });
});
