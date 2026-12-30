/** GG1 nhóm A: trang quản trị gọn lại mà không mất biểu mẫu hay liên kết nào. Dữ liệu MÔ PHỎNG (fixtures/gg1_a.ts). */
import { readFileSync } from "node:fs";
import { createElement, type ReactNode } from "react";
import { prerender } from "react-dom/static";
import { createTranslator, NextIntlClientProvider } from "next-intl";
import { coGiu } from "../src/i18n/giu_cho";
import { describe, expect, it, vi } from "vitest";
import en from "../messages/en.json";
import viMsg from "../messages/vi.json";
import { datRest, kho } from "../scripts/soi/gia";
import { bangGiaA, KY, type Kieu } from "./fixtures/gg1_a";
import { goiYMau } from "./fixtures/gg1_a_goi_y";
import GoiYChiTieu from "../src/components/phan_bo/GoiYChiTieu";

const hoa = vi.hoisted(() => ({ ten: (...t: string[]) => () => Object.fromEntries(t.map((x) => [x, `/act/${x}`])) }));
vi.mock("server-only", () => ({}));
vi.mock("next-intl/server", () => ({
  getMessages: async () => ({}),
  getLocale: async () => "vi",
  getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) =>
    createTranslator({ locale, messages: (locale === "en" ? en : viMsg) as never, namespace: namespace as never, timeZone: "Asia/Ho_Chi_Minh" }),
}));
vi.mock("@/lib/auth/phien", () => ({ layPhien: async () => ({ rest: kho().rest, uid: "u", token: "t" }) }));
vi.mock("@/lib/dong_y/chan", () => ({ chanChuaDongY: async () => {} }));
vi.mock("@/lib/auth/guard", () => ({ requirePortal: async () => ({ email: "qt@example.edu.vn" }) }));
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ refresh() {} }), notFound: () => {}, redirect: () => {} }));
vi.mock("@/i18n/navigation", () => ({ Link: (p: object) => createElement("a", p), usePathname: () => "/", useRouter: () => ({}) }));
vi.mock("@/app/[locale]/a/[org]/hoc-ky/actions", hoa.ten("chuyenGiaiDoanAction", "datXemTruocAction", "duyetClb", "ganGiaoVien", "goGiaoVien",
  "themBuoi", "themClb", "themVaoNhom", "tangChoAction", "datClbNhom", "boKhoiNhom", "taoNhomDuTru", "xoaBuoi", "saoChepHocKyAction", "taoHocKy", "nhacDangKyAction", "luuChuDeClb", "datHanDong"));
vi.mock("@/app/[locale]/a/[org]/hoc-ky/[term]/phan-bo/actions", hoa.ten("chonLanXepAction", "xepThuAction"));

import TrangChu from "../src/app/[locale]/a/[org]/page";
import DsHocKy from "../src/app/[locale]/a/[org]/hoc-ky/page";
import HocKy from "../src/app/[locale]/a/[org]/hoc-ky/[term]/page";
import PhanBo from "../src/app/[locale]/a/[org]/hoc-ky/[term]/phan-bo/page";
import TienDo from "../src/app/[locale]/a/[org]/hoc-ky/[term]/tien-do/page";

const p = { params: Promise.resolve({ org: "thpt-mau", term: KY }), searchParams: Promise.resolve({}) };
async function dung(Trang: (x: never) => unknown, k: Kieu): Promise<string> {
  datRest(bangGiaA(k));
  const noi = (await (Trang as (x: unknown) => Promise<ReactNode>)(p)) as ReactNode;
  // eslint-disable-next-line react/no-children-prop -- tệp .ts
  const { prelude } = await prerender(createElement(NextIntlClientProvider, { locale: "vi", timeZone: "Asia/Ho_Chi_Minh", messages: viMsg as never, children: noi }));
  return (await new Response(prelude).text()).replaceAll("<!-- -->", "");
}
/** Phần thấy được khi chưa mở hàng nào: bỏ <details> đóng, từ trong ra ngoài (giữ lại chữ trong <summary>). */
function ngoaiGap(h: string): string {
  const trong = /<details(?![^>]* open)[^>]*>\s*<summary[^>]*>((?:(?!<\/summary>)[\s\S])*)<\/summary>(?:(?!<details|<\/details>)[\s\S])*<\/details>/g;
  for (let cu = ""; cu !== h; ) { cu = h; h = h.replace(trong, "$1"); }
  return h;
}
const dem = (h: string, s: string) => h.split(s).length - 1;
const tap = (h: string, re: RegExp) => [...new Set([...h.matchAll(re)].map((m) => m[1].replaceAll("&amp;", "&")))].sort();
const viec = (h: string) => tap(h, /action="\/act\/(\w+)"/g);
const lienKet = (h: string) => tap(h, /href="([^"]+)"/g);
const KY_URL = `/a/thpt-mau/hoc-ky/${KY}`;
const trong = (h: string, ...duong: string[]) => { for (const d of duong) expect(lienKet(h).some((x) => x.endsWith(d)), d).toBe(true); };

describe("GG1 trang chủ quản trị", () => {
  it("chỉ bước đang làm có mô tả và nút chính; lớp ngoài sáu lớp đầu được gấp", async () => {
    const h = await dung(TrangChu, { phase: "OPEN", moKhoa: true, thieu: 1 });
    const buoc = viMsg.trangChuAdmin.thuatSi.buoc;
    expect(h).toContain(buoc.moDongCong.moTa);
    for (const k of ["nhapDanhSach", "chuanBi", "phatMa", "xepCongBo"] as const) expect(h).not.toContain(buoc[k].moTa);
    expect(dem(h, "btn-primary")).toBe(1);
    expect(dem(ngoaiGap(h), '<th scope="row">')).toBe(6);
    expect(dem(h, '<th scope="row">')).toBe(18);
    trong(h, "/hoc-ky", KY_URL, `${KY_URL}/tien-do`, "/hoc-ky/t0", "/nhat-ky", "/xoa-du-lieu");
    expect(ngoaiGap(h)).toContain("qt@example.edu.vn");
    expect(ngoaiGap(h)).toContain("3 lần");
    expect(h).not.toContain("<form");
  });
  it("đã xong năm bước: việc tiếp theo vẫn hiện", async () => {
    const h = await dung(TrangChu, { phase: "PUBLISHED" });
    expect(h).toContain('id="viec"');
    expect(dem(h, "btn-primary")).toBe(0);
  });
});

describe("GG1 danh sách học kỳ", () => {
  it("tạo và sao chép được gấp, đủ liên kết", async () => {
    const h = await dung(DsHocKy, {});
    expect(viec(h)).toEqual(["saoChepHocKyAction", "taoHocKy"]);
    expect(viec(ngoaiGap(h))).toEqual([]);
    trong(h, KY_URL, "/hoc-ky/t0", "/hoc-ky/t1", "/hoc-ky/t2");
  });
  it("chưa có học kỳ: ô tạo mở sẵn", async () => {
    expect(viec(ngoaiGap(await dung(DsHocKy, { rong: true })))).toEqual(["taoHocKy"]);
  });
});

describe("GG1 trang học kỳ", () => {
  const CHUNG = ["chuyenGiaiDoanAction", "ganGiaoVien", "goGiaoVien"];
  it("PRECHECK: đủ biểu mẫu; chỉ chuyển giai đoạn, duyệt và thẻ chủ đề nằm ngoài phần gấp", async () => {
    const h = await dung(HocKy, { phase: "PRECHECK", thieu: 2 });
    // xoaBuoi nằm sau bước xác nhận (XoaCoXacNhan) nên chưa có trong HTML.
    expect(viec(h)).toEqual([...CHUNG, "boKhoiNhom", "datClbNhom", "datHanDong", "datXemTruocAction", "duyetClb", "luuChuDeClb", "taoNhomDuTru", "themBuoi", "themClb", "themVaoNhom"].sort());
    const thay = ngoaiGap(h);
    // BT17: chủ đề không còn gấp; mỗi câu lạc bộ một thẻ ở cuối trang, nút lưu là nút phụ.
    expect(viec(thay)).toEqual(["chuyenGiaiDoanAction", "datHanDong", "duyetClb", "luuChuDeClb"]);
    expect(dem(thay, "btn-primary")).toBe(1);
    expect(thay).toContain("3 câu lạc bộ chờ duyệt.");
    expect(thay).toContain("2 câu lạc bộ chưa gán giáo viên.");
    expect(thay).toContain(viMsg.hocKy.chiTiet.chuaGan);
    // DR1: nhóm đông hơn số chỗ thì cảnh báo hiện ngoài phần gấp; nhóm chưa giữ chỗ hiện ở tình trạng của hàng.
    expect(thay).toMatch(/Học sinh khối 12 đông hơn số chỗ của [\s\S]{0,80}chỉ có 21 chỗ, ít hơn số thành viên của nhóm/);
    expect(h).toContain("1 nhóm chưa giữ chỗ");
    expect(dem(h, viMsg.hocKy.chiTiet.duyetHint)).toBe(1);
    expect(h).not.toMatch(/<details[^>]* open/);
  });
  it("chưa có buổi: ô thêm buổi hiện ngay", async () => {
    const h = await dung(HocKy, { phase: "SETUP", rong: true, thieu: 2 });
    expect(viec(ngoaiGap(h))).toContain("themBuoi");
    expect(dem(ngoaiGap(h), "btn-primary")).toBe(1);
  });
  it("mỗi giai đoạn chỉ có liên kết dùng được, trang của giai đoạn đứng đầu", async () => {
    const thuTu = (h: string) => [...h.matchAll(/class="hang-lk" href="([^"]+)"/g)].map((m) => m[1].split("/").pop());
    expect(thuTu(await dung(HocKy, { phase: "PRECHECK" }))).toEqual([]);
    expect(thuTu(await dung(HocKy, { phase: "OPEN" }))).toEqual(["tien-do", "so-nhap"]);
    expect(thuTu(await dung(HocKy, { phase: "PUBLISHED" }))).toEqual(["phan-bo", "tien-do", "so-nhap"]);
    trong(await dung(HocKy, { phase: "PUBLISHED" }), `/api/hoc-ky/${KY}/nghien-cuu`);
    expect(ngoaiGap(await dung(HocKy, { phase: "OPEN" }))).toContain(viMsg.hocKy.chiTiet.xuatCanhBao);
  });
  it("xem nhu cầu: số học sinh hiện, ô tăng chỗ gấp", async () => {
    const h = await dung(HocKy, { phase: "DEMAND_REVIEW" });
    expect(ngoaiGap(h)).toContain("học sinh chọn đầu tiên");
    expect(viec(h)).toContain("tangChoAction");
    expect(viec(ngoaiGap(h))).not.toContain("tangChoAction");
  });
});

describe("GG1 trang xếp câu lạc bộ", () => {
  const trang = (...ten: string[]) => ten.map((x) => `${KY_URL}/${x}`);
  const DU = [...trang("lich", "cong-bang", "danh-sach", "bien-ban", "phieu", "bao-cao", "vong-2", "vong-2?pv=doi_clb", "khieu-nai", "goi-y-chi-tieu",
    "danh-sach-cho", "doi-cho", "thong-bao-clb", "diem-danh", "tinh-hinh-clb", "su-kien"), `/tu-kiem/${KY}`];
  it("đã công bố: đủ liên kết trong hàng, không nút chính, cam kết vẫn thấy", async () => {
    const h = await dung(PhanBo, { phase: "PUBLISHED", chon: true });
    for (const d of DU) expect(lienKet(h).some((x) => x.endsWith(d)), d).toBe(true);
    expect(dem(h, "btn-primary")).toBe(0);
    const thay = ngoaiGap(h);
    expect(thay).toContain("Hạt giống bốc thăm là 41");
    expect(lienKet(thay).some((x) => x.includes("tu-kiem"))).toBe(true);
    for (const s of [viMsg.hocKy.phanBo.theoClb, viMsg.ketQua.phanHoi.admin.tieuDe, viMsg.bs1.admin.tieuDe]) expect(thay).toContain(s);
    expect(thay).toContain("410/824");
  });
  it("đang xếp: một nút chính, chọn lần mới nhất, bảng câu lạc bộ mở", async () => {
    const h = await dung(PhanBo, { phase: "ALLOCATED" });
    expect(dem(h, "btn-primary")).toBe(1);
    expect(viec(h)).toEqual(["chonLanXepAction", "xepThuAction"]);
    expect(h).toContain('id="theo-clb"');
    expect(h).not.toContain(" · ");
  });
});

describe("GG1 trang tiến độ", () => {
  it("nút nhắc đứng trước bảng", async () => {
    const h = await dung(TienDo, { phase: "OPEN" });
    expect(h.indexOf("/act/nhacDangKyAction")).toBeGreaterThan(0);
    expect(h.indexOf("/act/nhacDangKyAction")).toBeLessThan(h.indexOf("<table"));
    expect(dem(h, "btn-primary")).toBe(1);
    expect(h).not.toContain(" · ");
  });
});

describe("GG1 gợi ý chỉ tiêu", () => {
  it("đề xuất, bốn con số, lượt xếp kém hơn và nút tải vẫn thấy; chi tiết và bảng dài được gấp, đủ khi in", async () => {
    const g = coGiu(createTranslator({ locale: "vi", messages: viMsg as never, namespace: "hocKy.goiYChiTieu" as never })).long;
    const d = goiYMau();
    const { prelude } = await prerender(createElement(GoiYChiTieu, { d, g, thu: async () => ({}), an: { locale: "vi", term: KY } }));
    const h = (await new Response(prelude).text()).replaceAll("<!-- -->", "");
    const thay = ngoaiGap(h);
    expect(dem(thay, 'class="gy-o"')).toBe(4);
    expect(thay).toContain("download=");
    expect(thay).toContain(g("in"));
    expect(dem(thay, g("luuY", { d: 1, dv: g("luot") }))).toBe(d.buoc.slice(0, 5).filter((b) => b.ket_qua!.so_xuong).length);
    expect(thay).not.toContain("<table");
    expect(thay).not.toContain("<select");
    expect(h).toContain("<table");
    expect(h).toContain("<select");
    expect(thay).toContain("5/14 câu lạc bộ");
    expect(dem(h, "btn-primary")).toBe(1);
    expect(readFileSync("src/app/globals.css", "utf8")).toContain(".gy details::details-content { content-visibility: visible;");
  });
});
