import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import {
  cacLop, dangLoc, demHocSinh, docLoc, locDanhSach, LOP_TRONG, thamSoLoc, theoClb, theoLop, type DanhSachXep,
} from "@/lib/phan_bo/danh_sach";

const goc = join(__dirname, "..");
const css = readFileSync(join(goc, "src/app/globals.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const tep = (d: string): string[] => readdirSync(d).flatMap((f) => {
  const p = join(d, f);
  return statSync(p).isDirectory() ? tep(p) : p.endsWith(".tsx") ? [p] : [];
});

const D: DanhSachXep = {
  term: { id: "t", name: "HK1", phase: "PUBLISHED" },
  pham_vi: "admin", clb_phu_trach: null, lop_duoc_gan: null,
  buoi: [{ id: "d1", label: "Thứ 3" }, { id: "d2", label: "Thứ 5" }],
  clb: [{ id: "c1", name: "Cờ vua", day_id: "d1" }, { id: "c2", name: "Bóng rổ", day_id: "d2" }],
  hoc_sinh: [
    { k: 1, day_id: "d1", club_id: "c1", ten: "Nguyễn Đức An", ma: "HS01", lop: "10A2" },
    { k: 1, day_id: "d2", club_id: "c2", ten: "Nguyễn Đức An", ma: "HS01", lop: "10A2" },
    { k: 2, day_id: "d1", club_id: "c1", ten: "Trần Lan", ma: "HS02", lop: "10A10" },
    { k: 3, day_id: "d1", club_id: null, ten: "Lê Đông", ma: "HS03", lop: "" },
  ],
};
const loc = (tim: string, lop: string | null = null) => locDanhSach(D, { tim, lop });
const ma = (d: DanhSachXep) => [...new Set(d.hoc_sinh.map((h) => h.ma))];

describe("PX25: tìm và lọc danh sách xếp", () => {
  it("không lọc thì dữ liệu giữ nguyên", () => {
    expect(loc("")).toBe(D);
    expect(dangLoc(docLoc({}))).toBe(false);
  });
  it("tìm không cần dấu, không phân biệt hoa thường, khớp mọi từ, theo tên / mã / lớp", () => {
    expect(ma(loc("duc an"))).toEqual(["HS01"]);
    expect(ma(loc("AN ĐỨC"))).toEqual(["HS01"]);
    expect(ma(loc("hs02"))).toEqual(["HS02"]);
    expect(ma(loc("lan 10a10"))).toEqual(["HS02"]);
    expect(ma(loc("lan 10a2"))).toEqual([]);
  });
  it("lọc lớp khớp đúng tên lớp, có cả học sinh chưa xếp lớp", () => {
    expect(ma(loc("", "10A2"))).toEqual(["HS01"]);
    expect(ma(loc("", "10A1"))).toEqual([]);
    expect(ma(loc("", ""))).toEqual(["HS03"]);
    expect(cacLop(D)).toEqual(["10A2", "10A10", ""]);
  });
  it("đọc và ghi URL khớp nhau, bỏ giá trị lạ và chuỗi quá dài", () => {
    for (const l of [{ tim: "an", lop: "10A2" }, { tim: "", lop: "" }, { tim: "x", lop: null }]) expect(docLoc(thamSoLoc(l))).toEqual(l);
    expect(docLoc({ tim: ["a", "b"], lop: "" })).toEqual({ tim: "", lop: null });
    expect(docLoc({ tim: "a".repeat(500) }).tim).toHaveLength(80);
    expect(thamSoLoc({ tim: "", lop: "" })).toEqual({ lop: LOP_TRONG });
  });
  it("đếm học sinh khác nhau; em chưa có chỗ chỉ có ở danh sách theo lớp", () => {
    expect(demHocSinh(D, "clb")).toBe(2);
    expect(demHocSinh(D, "lop")).toBe(3);
    expect(demHocSinh(loc("dong"), "clb")).toBe(0);
    expect(demHocSinh(loc("dong"), "lop")).toBe(1);
  });
  it("lọc không mở rộng phạm vi của giáo viên", () => {
    const gv: DanhSachXep = { ...D, pham_vi: "giao_vien", clb_phu_trach: ["c2"], lop_duoc_gan: ["10A10"] };
    const x = locDanhSach(gv, { tim: "hs0", lop: null });
    expect(theoClb(x).map((c) => c.id)).toEqual(["c2"]);
    expect(theoLop(x).map((l) => l.lop)).toEqual(["10A10"]);
  });
  it("hai ngôn ngữ có cùng khoá", () => {
    const khoa = (o: object): string[] => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? khoa(v).map((x) => `${k}.${x}`) : [k]));
    expect(khoa(en.danhSach.loc)).toEqual(khoa(vi.danhSach.loc));
  });
});

describe("PX25: khung bảng chung", () => {
  it("tên cột đứng yên khi cuộn và có nền che dòng bên dưới", () => {
    const m = /\.table-wrap thead th \{([^}]*)\}/.exec(css)!;
    expect(m[1]).toMatch(/position: sticky/);
    expect(m[1]).toMatch(/background:/);
  });
  it("in ra đủ mọi dòng: bản in bỏ chiều cao tối đa của khung", () => {
    const in_ = css.slice(css.lastIndexOf("@media print"));
    expect(in_).toMatch(/\.table-wrap \{[^}]*max-block-size: none[^}]*overflow: visible/);
  });
  it("cột số căn phải; tên cột và ô luôn đi cùng nhau", () => {
    expect(css).toMatch(/\.table-wrap \.cot-so \{[^}]*text-align: end/);
    for (const p of tep(join(goc, "src"))) {
      const s = readFileSync(p, "utf8");
      if (!s.includes("cot-so")) continue;
      expect(s, p).toMatch(/<th[^>]*className="cot-so/);
      expect(s, p).toMatch(/<td[^>]*className="cot-so/);
    }
  });
});
