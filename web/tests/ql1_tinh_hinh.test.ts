import { readFileSync } from "node:fs";
import { join } from "node:path";
import { IntlMessageFormat } from "intl-messageformat";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { CO_TINH_HINH, ngayHien, phanTram, soLieuLyDo, type ClbTinhHinh } from "@/lib/phan_bo/tinh_hinh";

const khoa = (o: object, goc = ""): string[] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === "string" ? [goc + k] : khoa(v as object, `${goc}${k}.`)));

describe("QL1 tình hình CLB", () => {
  it("không có số liệu thì không phải 0 %", () => {
    expect(phanTram(null)).toBeNull();
    expect(phanTram(0)).toBe(0);
    expect(phanTram(0.756)).toBe(76);
  });

  it("ngày không lệch múi giờ", () => {
    expect(ngayHien("2026-12-01", "en")).toBe("01/12/2026");
  });

  it("vi và en cùng khoá, mỗi cờ có nhãn", () => {
    expect(khoa(vi.hocKy.tinhHinh).sort()).toEqual(khoa(en.hocKy.tinhHinh).sort());
    for (const c of CO_TINH_HINH) expect(vi.hocKy.tinhHinh.lyDo[c]).toBeTruthy();
  });

  it("mỗi cờ là một câu có số thật của câu lạc bộ", () => {
    const c: ClbTinhHinh = {
      id: "x", name: "Bóng rổ", buoi: null, so_em: 32, so_buoi: 8, buoi_cuoi: "2026-12-01", co_mat: 1, vang: 1, vang_phep: 0,
      ti_le: 0.5, ti_le_3_cuoi: 0.62, ti_le_3_truoc: 0.85, so_em_hay_vang: 7, so_ngay: 27, co: [...CO_TINH_HINH],
    };
    const so = soLieuLyDo(c);
    for (const [ngon, m] of [["vi", vi], ["en", en]] as const) {
      const cau = CO_TINH_HINH.map((k) => new IntlMessageFormat(m.hocKy.tinhHinh.lyDo[k], ngon).format(so) as string);
      expect(cau[0]).toContain("27");
      expect(cau[1]).toMatch(/85%.*62%/);
      expect(cau[2]).toMatch(/7 .*32/);
    }
  });

  it("vàng chỉ dành cho bốc thăm, hàng không đóng hộp (DESIGN.md)", () => {
    for (const p of ["src/app/[locale]/a/[org]/hoc-ky/[term]/tinh-hinh-clb/page.tsx", "src/components/ho_so/HangClb.tsx", "src/components/ho_so/HoSoClbView.tsx"]) {
      expect(readFileSync(join(process.cwd(), p), "utf-8")).not.toMatch(/chip-selective|notice-item/);
    }
  });

  it("lời tiếng Việt không xưng «em»", () => {
    expect(Object.values(vi.hocKy.tinhHinh).map((v) => JSON.stringify(v)).join(" ")).not.toMatch(/(^|[\s"])em([\s".,]|$)/i);
  });
});
