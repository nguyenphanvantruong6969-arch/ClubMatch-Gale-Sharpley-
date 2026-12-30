/** NC1: bấm ở mục ngày nghỉ thì lời đáp nằm trong mục đó. Dữ liệu MÔ PHỎNG. */
import { createElement } from "react";
import { veChuoi as renderToStaticMarkup } from "./ve_co_loi_van";
import { createTranslator } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import vi_ from "../messages/vi.json";

vi.mock("server-only", () => ({}));
vi.mock("next-intl/server", () => ({
  getMessages: async () => ({}),
  getLocale: async () => "vi",
  getTranslations: async ({ namespace }: { namespace: string }) => createTranslator({ locale: "vi", messages: vi_ as never, namespace: namespace as never }),
}));
vi.mock("next/navigation", () => ({ redirect: (u: string) => { throw new Error(u); } }));
let kq: unknown;
vi.mock("@/lib/auth/phien", () => ({ layPhien: async () => ({ rest: { rpc: async () => kq } }) }));

const lich = await import("@/app/[locale]/a/[org]/hoc-ky/[term]/lich/actions");
const { default: NgayNghiChung } = await import("@/components/hoc_ky/NgayNghiChung");

const TERM = "6f1c2a7e-3b4d-4c5e-8f9a-0b1c2d3e4f5a";
const form = () => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ locale: "vi", org: "thpt-mau", term: TERM, id: TERM })) f.set(k, v);
  return f;
};
const den = (a: (f: FormData) => Promise<void>) => a(form()).then(() => "", (e: Error) => e.message);

describe("NC1 lời đáp ở đúng mục", () => {
  it.each([["themNgayNghiAction", { id: TERM }], ["goNgayNghiAction", { so_nhan: 3 }], ["baoNgayNghiAction", { da_gui: true, so_nhan: 812 }], ["baoNgayNghiAction", { da_gui: false }]] as const)(
    "%s được: quay về mục ngày nghỉ", async (ten, data) => {
      kq = { ok: true, data, errors: [] };
      expect(await den(lich[ten])).toMatch(/[?&]muc=nghi#ngay-nghi$/);
    });
  it("lỗi cũng quay về mục, kèm mã lỗi", async () => {
    kq = { ok: false, data: null, errors: [{ code: "ngay_nghi_sai", params: {} }] };
    expect(await den(lich.themNgayNghiAction)).toBe(`/a/thpt-mau/hoc-ky/${TERM}/lich?loi=ngay_nghi_sai&muc=nghi#ngay-nghi`);
  });
  it("lời đáp đứng ngay dưới tiêu đề mục, và «Thêm một đợt nghỉ» đứng trên danh sách", async () => {
    const d = { tu: "2026-09-01", den: "2027-05-31", hom_nay: "2027-01-06", giai_doan: "PUBLISHED",
      ngay_nghi: [{ id: TERM, ten: "Tết", tu: "2027-01-11", den: "2027-01-24", da_bao: false, so_buoi: 4, so_nguoi: 30, so_da_bao: 0 }] };
    const html = renderToStaticMarkup(await NgayNghiChung({ locale: "vi", d, moi: "", an: null, bao: createElement("p", null, "LỜI ĐÁP") }));
    expect(html).toMatch(/id="ngay-nghi"[^>]*>.*?<\/h2><p>LỜI ĐÁP<\/p>/);
    expect(html.indexOf("Thêm một đợt nghỉ")).toBeLessThan(html.indexOf("hang-ds"));
  });
});
