import { readFileSync } from "node:fs";
import { coGiu } from "@/i18n/giu_cho";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import TrangGiaoVienView, { type DuLieuTrang } from "../src/components/giao_vien/TrangGiaoVienView";
import type { Clb, HocKy } from "../src/lib/hoc_ky/du_lieu";
import { GIAI_DOAN, type GiaiDoan } from "../src/lib/hoc_ky/giai_doan";
import { coClbDangChay, nhomCuaGiaiDoan, xepTrang } from "../src/lib/portal/trang_giao_vien";
import { tabGiaoVien } from "../src/lib/portal/tab_cong";

const hk = (id: string, phase: GiaiDoan): HocKy => ({ id, org_id: "o", name: `Kỳ ${id}`, phase, opens_at: null, closes_at: null, copied_from: null });
const clb = (id: string, term_id: string, them: Partial<Clb> = {}): Clb => ({
  id, term_id, day_id: "d1", name: `CLB ${id}`, description: "", type: "LIMITED", capacity: 30, room_capacity: null, min_members: 10, max_groups: null, approved: true,
  setup_answers: { lich_sinh_hoat: "Thứ Sáu 15:30", ly_do_gioi_han: "phòng nhỏ" }, ...them,
});
const dich = (m: Record<string, unknown>) => (k: string) => k.split(".").reduce<unknown>((o, p) => (o as Record<string, unknown>)[p], m) as string;

const dung = (terms: HocKy[], clbs: Clb[], them: Partial<DuLieuTrang> = {}, lang: "vi" | "en" = "vi") =>
  renderToStaticMarkup(createElement(TrangGiaoVienView, {
    d: {
      locale: lang, org: "x", xep: xepTrang(clbs, terms), terms, chuNhiem: false,
      buoi: new Map([["d1", "Thứ Sáu"]]), soLieu: new Map(), hkSuKien: terms.find((t) => ["PUBLISHED", "APPEAL", "MONITORING"].includes(t.phase))?.id,
      nhan: nhan(lang), ...them,
    },
  }));

function nhan(lang: "vi" | "en"): DuLieuTrang["nhan"] {
  const m = (lang === "vi" ? vi : en) as unknown as { hocKy: Record<string, unknown> };
  const goc = dich(m.hocKy);
  return coGiu((k: string, v?: Record<string, string | number>) => Object.entries(v ?? {}).reduce((s, [a, b]) => s.replace(`{${a}}`, String(b)), goc(k))).long;
}
const soLan = (h: string, s: string) => h.split(s).length - 1;

describe("GV1: giai đoạn → màn hình", () => {
  it("mọi giai đoạn thuộc đúng một nhóm", () => {
    expect(GIAI_DOAN.map(nhomCuaGiaiDoan)).toEqual(["thietLap", "thietLap", "cho", "cho", "nhuCau", "cho", "dangChay", "dangChay", "dangChay", "luuTru"]);
  });
  it("học kỳ đang chạy đứng đầu, lưu trữ tách riêng, CLB không thấy học kỳ thì bỏ", () => {
    const terms = [hk("s", "PRECHECK"), hk("a", "ARCHIVED"), hk("r1", "MONITORING"), hk("r2", "PUBLISHED"), hk("o", "OPEN")];
    const x = xepTrang([clb("1", "s"), clb("2", "a"), clb("3", "r1"), clb("4", "r2"), clb("5", "o"), clb("6", "khac"), clb("7", "r1")], terms);
    expect(x.hienTai.map((g) => [g.nhom, g.hk.id, g.clb.map((c) => c.id)])).toEqual([
      ["dangChay", "r1", ["3", "7"]], ["dangChay", "r2", ["4"]], ["thietLap", "s", ["1"]], ["cho", "o", ["5"]],
    ]);
    expect(x.luuTru.map((g) => g.hk.id)).toEqual(["a"]);
    expect(coClbDangChay(x)).toBe(true);
    expect(coClbDangChay(xepTrang([clb("1", "s")], terms))).toBe(false);
  });
  it("tab Điểm danh chỉ thêm khi có CLB đang chạy, mặc định như cũ", () => {
    expect(tabGiaoVien("vi", "x", "clb", dich(vi.congTab)).map((m) => m.href)).toEqual(["/t/x", "/t/x/thu-thach"]);
    expect(tabGiaoVien("vi", "x", "diemDanh", dich(vi.congTab), true).map((m) => [m.href, m.hienTai])).toEqual([["/t/x", false], ["/t/x/thu-thach", false], ["/t/x/diem-danh", true]]);
    expect(tabGiaoVien("en", "x", "clb", dich(en.congTab), true)[2].nhan).toBe(en.congTab.gv.diemDanh);
  });
});

describe("GV1: nội dung trang", () => {
  it("SETUP và PRECHECK: phiếu sửa được, không có phần đọc lại", () => {
    for (const p of ["SETUP", "PRECHECK"] as const) {
      const h = dung([hk("t", p)], [clb("1", "t")], { phieu: () => createElement("form", { id: "phieu" }) });
      expect(h).toContain('id="phieu"');
      expect(h).not.toContain("<details");
      expect(h).not.toContain("/diem-danh/");
    }
  });
  it("OPEN, CLOSED, ALLOCATED: một câu về học kỳ, phiếu đọc bằng chữ trong mục gấp, link thử thách cho SELECTIVE", () => {
    for (const p of ["OPEN", "CLOSED", "ALLOCATED"] as const) {
      const h = dung([hk("t", p)], [clb("1", "t", { type: "SELECTIVE" }), clb("2", "t")], { phieu: () => createElement("form") });
      expect(h).toContain(vi.hocKy.giaoVien.cho[p]);
      expect(soLan(h, "<details")).toBe(2);
      expect(h).toContain("<dl");
      expect(h).not.toMatch(/<input|<form|disabled/);
      expect(soLan(h, "/t/x/thu-thach/")).toBe(1);
      expect(h).toContain("/t/x/thu-thach/1");
    }
  });
  it("DEMAND_REVIEW: nhu cầu trước, phiếu gấp", () => {
    const h = dung([hk("t", "DEMAND_REVIEW")], [clb("1", "t")], { tangCho: (c) => createElement("div", { id: `tang-${c.id}` }) });
    expect(h.indexOf('id="tang-1"')).toBeGreaterThan(0);
    expect(h.indexOf('id="tang-1"')).toBeLessThan(h.indexOf("<details"));
  });
  it("đang chạy một CLB: một nút chính Điểm danh, số liệu và các liên kết của CLB", () => {
    const h = dung([hk("t", "MONITORING")], [clb("1", "t")], { soLieu: new Map([["1", { so_em: 25, so_buoi: 4, can_xem: 2 }]]), chuNhiem: true });
    expect(soLan(h, "btn-primary")).toBe(1);
    expect(h).toMatch(/btn-primary[^>]*href="\/t\/x\/diem-danh\/1"/);
    for (const u of ["/t/x/danh-sach?hk=t", "/t/x/thong-bao-clb/1", "/t/x/su-kien", "/t/x/ho-so-clb/1", "/t/x/lop"]) expect(h).toContain(u);
    expect(h).not.toMatch(/btn[^"]*"[^>]*href="\/t\/x\/lop"/);
    expect(h).toContain("Thứ Sáu");
    expect(h).toContain("25");
    expect(h).toContain(vi.hocKy.giaoVien.canXem.replace("{n}", "2"));
    expect(h).not.toMatch(/<input/);
  });
  it("đang chạy bốn CLB: bốn hàng gọn, không nút chính nào tranh nhau", () => {
    const h = dung([hk("t", "PUBLISHED")], ["1", "2", "3", "4"].map((i) => clb(i, "t")), { soLieu: new Map() });
    expect(soLan(h, "gv-hang\"")).toBe(4);
    expect(soLan(h, "btn-primary")).toBe(0);
    expect(soLan(h, "/diem-danh/")).toBe(4);
  });
  it("không đọc được số liệu: vẫn có CLB và liên kết, nói rõ, không hiện số 0", () => {
    const h = dung([hk("t", "APPEAL")], [clb("1", "t")], { soLieu: new Map([["1", null]]) });
    expect(h).toContain(vi.hocKy.giaoVien.chuaTaiSo);
    expect(h).toContain("/t/x/diem-danh/1");
    expect(h).not.toContain(">0<");
    expect(h).not.toContain("gv-can");
  });
  it("không đọc được số liệu: nói một lần dưới tên học kỳ, không có <p> trong <dl>", () => {
    const h = dung([hk("t", "PUBLISHED")], [clb("1", "t"), clb("2", "t")]);
    expect(soLan(h, vi.hocKy.giaoVien.chuaTaiSo)).toBe(1);
    expect(h.indexOf(vi.hocKy.giaoVien.chuaTaiSo)).toBeLessThan(h.indexOf("gv-hang"));
    expect(h).not.toContain("<dl class=\"gv-so\"");
  });
  it("danh sách điểm danh không bị cắt ngang trên điện thoại", () => {
    // NH4: hàng kẻ mảnh thay bảng, nên không còn gì để cắt.
    const ds = readFileSync(join(__dirname, "../src/components/diem_danh/DsClbDiemDanh.tsx"), "utf8");
    expect(ds).toContain("list-rows dd-clb");
    expect(ds).not.toContain("<table");
  });
  it("mỗi học kỳ một câu nói đang ở đâu; lời dặn tăng chỗ chỉ một lần", () => {
    for (const p of GIAI_DOAN.filter((g) => g !== "ARCHIVED" && g !== "MONITORING")) expect(dung([hk("t", p)], [clb("1", "t")])).toContain((vi.hocKy.giaoVien.cho as Record<string, string>)[p]);
    expect(soLan(dung([hk("t", "DEMAND_REVIEW")], [clb("1", "t"), clb("2", "t")]), vi.hocKy.nhuCau.moTa)).toBe(1);
  });
  it("NT3: không còn dòng đếm và câu đang sinh hoạt; cảnh báo chỉ hiện khi có việc cần xem", () => {
    const h = dung([hk("t", "MONITORING")], [clb("1", "t")], { soLieu: new Map([["1", { so_em: 18, so_buoi: 6, can_xem: 0 }]]) });
    for (const chu of ["18 học sinh", "cảnh báo", "đang sinh hoạt trong học kỳ", "gv-so"]) expect(h).not.toContain(chu);
  });
  it("XT1: giới thiệu sau phiếu khi thiết lập, gấp cạnh phiếu ở giai đoạn sau, không có ở lưu trữ", () => {
    const gioiThieu = (c: Clb, gon: boolean) => createElement("div", { id: `gt-${c.id}`, "data-gon": String(gon) });
    const phieu = () => createElement("form", { id: "phieu" });
    for (const p of GIAI_DOAN) {
      const h = dung([hk("t", p)], [clb("1", "t")], { gioiThieu, phieu });
      if (p === "ARCHIVED") expect(h).not.toContain('id="gt-1"');
      else if (p === "SETUP" || p === "PRECHECK") expect(h).toMatch(/id="phieu".*id="gt-1" data-gon="false"/);
      else expect(h).toMatch(/gv-cuoi.*<\/details><div id="gt-1" data-gon="true"/);
    }
  });
  it("hai học kỳ đang chạy: link đi thẳng vào CLB; sự kiện chỉ ở học kỳ mà trang sự kiện mở", () => {
    const h = dung([hk("moi", "PUBLISHED"), hk("cu", "MONITORING")], [clb("1", "moi"), clb("2", "cu")]);
    expect(h).toContain("/t/x/diem-danh/1");
    expect(h).toContain("/t/x/diem-danh/2");
    expect(h).toContain("/t/x/danh-sach?hk=cu");
    expect(soLan(h, "/t/x/su-kien")).toBe(1);
  });
  it("lưu trữ nằm trong mục gấp Học kỳ trước, có link hồ sơ", () => {
    const h = dung([hk("a", "ARCHIVED")], [clb("1", "a")]);
    expect(h).toContain(vi.hocKy.giaoVien.hocKyTruoc);
    expect(h.indexOf("<details")).toBeLessThan(h.indexOf("/t/x/ho-so-clb/1"));
    expect(h).not.toContain("/diem-danh/");
  });
  it("chỉ có lớp chủ nhiệm: link lớp là nút chính; không có gì: nói ai gán và sẽ thấy gì", () => {
    const lop = dung([], [], { chuNhiem: true });
    expect(lop).toMatch(/btn-primary[^>]*href="\/t\/x\/lop"/);
    expect(lop).toContain(vi.hocKy.giaoVien.chuaCo);
    const trong = dung([], []);
    expect(trong).toContain(vi.hocKy.giaoVien.chuaCo);
    expect(trong).not.toContain("btn-primary");
  });
  it("tiếng Anh: link có /en, khoá vi và en khớp nhau", () => {
    expect(dung([hk("t", "PUBLISHED")], [clb("1", "t")], {}, "en")).toContain("/en/t/x/diem-danh/1");
    const khoa = (o: object, p = ""): string[] => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? khoa(v as object, `${p}${k}.`) : [p + k]));
    expect(khoa(vi.hocKy.giaoVien)).toEqual(khoa(en.hocKy.giaoVien));
    expect(khoa(vi.congTab)).toEqual(khoa(en.congTab));
  });
  it("chữ mới không dùng «em», không dấu ·", () => {
    const h = dung([hk("t", "MONITORING"), hk("o", "OPEN")], [clb("1", "t"), clb("2", "o")], { chuNhiem: true });
    expect(h).not.toMatch(/·|(^|[\s>])em([\s<.,])/);
  });
});
