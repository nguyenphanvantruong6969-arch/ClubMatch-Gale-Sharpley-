import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import ChiTietClb from "../src/components/dang_ky/ChiTietClb";
import { chiTietClb, ngayGioVn } from "../src/lib/dang_ky/chi_tiet";
import { ganThuThach } from "../src/lib/dang_ky/du_lieu";
import type { Rest } from "../src/lib/db/rest";
import { macDinh } from "../src/lib/hoc_ky/huy_chuong";
import { phieuRong, thanhPayload, type ClbDangKy, type NgayDangKy } from "../src/lib/hoc_ky/phieu_dang_ky";
import en from "../messages/en.json";
import vi from "../messages/vi.json";

const goc = new URL("../", import.meta.url).pathname;
const doc = (p: string) => readFileSync(join(goc, p), "utf-8");

const sel: ClbDangKy = { id: "s1", day_id: "d1", name: "CLB <b>Robot</b>", description: "  Lắp robot  ", type: "SELECTIVE", room_capacity: 30 };
const free: ClbDangKy = { id: "f1", day_id: "d1", name: "Cờ vua", description: "", type: "FREE" };

describe("chiTietClb (thuần)", () => {
  it("giờ Việt Nam dd/MM HH:mm; chuỗi hỏng -> rỗng", () => {
    expect(ngayGioVn("2026-12-12T13:00:00Z")).toBe("12/12 20:00");
    expect(ngayGioVn("2026-12-31T18:30:00Z")).toBe("01/01 01:30");
    expect(ngayGioVn("hỏng")).toBe("");
  });
  it("Tuyển chọn chưa thấy thử thách -> sauKhiChon; có -> khung giờ", () => {
    expect(chiTietClb(sel)).toEqual({ ten: sel.name, loai: "SELECTIVE", moTa: "Lắp robot", sucChuaPhong: 30, tuyenChon: true, thuThach: "sauKhiChon" });
    const co = chiTietClb({ ...sel, thuThach: { opens_at: "2026-12-12T01:00:00Z", closes_at: "2026-12-12T03:00:00Z" } });
    expect(co.thuThach).toEqual({ mo: "12/12 08:00", dong: "12/12 10:00" });
    expect(chiTietClb({ ...sel, thuThach: { opens_at: "x", closes_at: "y" } }).thuThach).toBe("sauKhiChon");
  });
  it("loại khác không có thử thách; sức chứa không hợp lệ -> null", () => {
    const c = chiTietClb(free);
    expect(c.thuThach).toBeNull();
    expect(c.tuyenChon).toBe(false);
    expect(c.sucChuaPhong).toBeNull();
    expect(chiTietClb({ ...free, room_capacity: 0 }).sucChuaPhong).toBeNull();
    expect(chiTietClb({ ...free, room_capacity: 2.5 }).sucChuaPhong).toBeNull();
  });
});

describe("ganThuThach (đọc qua phiên của học sinh)", () => {
  const gia = (kq: { ok: boolean; data: unknown }) => {
    const goi: string[] = [];
    const rest = { select: async (b: string, q: string) => { goi.push(`${b}?${q}`); return { ...kq, errors: [] }; } } as unknown as Rest;
    return { rest, goi };
  };
  it("chỉ hỏi CLB Tuyển chọn, gắn khung giờ thấy được", async () => {
    const { rest, goi } = gia({ ok: true, data: [{ club_id: "s1", opens_at: "a", closes_at: "b" }] });
    const ds = await ganThuThach(rest, [sel, free]);
    expect(goi).toEqual(["challenge?club_id=in.(s1)&select=club_id,opens_at,closes_at"]);
    expect(ds[0].thuThach).toEqual({ opens_at: "a", closes_at: "b" });
    expect(ds[1]).toBe(free);
  });
  it("không có CLB Tuyển chọn -> không gọi; lỗi đọc -> giữ nguyên danh sách", async () => {
    const a = gia({ ok: true, data: [] });
    expect(await ganThuThach(a.rest, [free])).toEqual([free]);
    expect(a.goi).toEqual([]);
    const b = gia({ ok: false, data: null });
    expect(await ganThuThach(b.rest, [sel])).toEqual([sel]);
  });
});

describe("ChiTietClb (giao diện)", () => {
  const ve = (m: typeof vi, c: ClbDangKy) =>
    renderToStaticMarkup(createElement(NextIntlClientProvider, { locale: "vi", messages: m as never } as never, createElement(ChiTietClb, { clb: c })));
  it("nút có nhãn rõ, hộp thoại gốc có tiêu đề; tên được thoát HTML", () => {
    const h = ve(vi, sel);
    expect(h).toContain('aria-haspopup="dialog"');
    expect(h).toContain("<dialog");
    expect(h).toMatch(/aria-labelledby="[^"]+-ten"/);
    expect(h).not.toContain("<b>Robot</b>");
    expect(h).toContain("&lt;b&gt;Robot&lt;/b&gt;");
    expect(h).toContain(vi.dangKy.chiTiet.sauKhiChon);
    expect(h).toContain("30 chỗ");
    expect(h).toContain(vi.dangKy.chiTiet.dong);
  });
  it("CLB Tự do không có dòng thử thách; không mô tả -> câu thay thế (en)", () => {
    const h = ve(en as typeof vi, free);
    expect(h).not.toContain(en.dangKy.chiTiet.thuThach);
    expect(h).toContain(en.dangKy.chiTiet.khongMoTa);
    expect(h).toContain(en.dangKy.chiTiet.khongRo);
  });
  it("không có ảnh, không có form hay lời gọi ghi", () => {
    const s = doc("src/components/dang_ky/ChiTietClb.tsx");
    expect(s).not.toMatch(/<img|photo_path|<form|luuDangKy|fetch\(/);
  });
  it("đủ khoá vi/en như nhau", () => {
    expect(Object.keys(en.dangKy.chiTiet).sort()).toEqual(Object.keys(vi.dangKy.chiTiet).sort());
  });
});

describe("chọn CLB y như trước", () => {
  it("payload y hệt dù CLB có hay không có trường hiển thị mới", () => {
    const ngay: NgayDangKy[] = [{ id: "d1", label: "Thứ 2" }];
    const dung = (ds: ClbDangKy[]) => {
      const loaiCua = (id: string) => ds.find((c) => c.id === id)?.type ?? "LIMITED";
      const p = phieuRong(ngay);
      p.d1 = macDinh(ds.map((c) => c.id), loaiCua);
      return JSON.stringify(thanhPayload(p, ngay));
    };
    const cu = [{ ...sel, room_capacity: undefined }, free];
    const moi = [{ ...sel, thuThach: { opens_at: "2026-12-12T01:00:00Z", closes_at: "2026-12-12T03:00:00Z" } }, { ...free, room_capacity: 12 }];
    expect(dung(moi)).toBe(dung(cu));
    expect(dung(moi)).not.toMatch(/room_capacity|thuThach|opens_at/);
  });
  it("thẻ CLB giữ nguyên nút chọn; nút Chi tiết nằm ngoài nút thẻ", () => {
    const s = doc("src/components/dang_ky/DangKyForm.tsx");
    expect(s).toMatch(/<\/button>\s*<ChiTietClb clb=\{c\} \/>/);
    expect(s).toMatch(/onClick=\{\(\) => capNhat\(d\.id, \(x\) => \(chon \? boKhoiDanhSach/);
  });
});
