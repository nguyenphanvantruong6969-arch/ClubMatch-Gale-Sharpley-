import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTranslator } from "next-intl";
import { coGiu } from "@/i18n/giu_cho";
import ChangHocKy from "../src/components/hoc_ky/ChangHocKy";
import { CHANG, changCua } from "../src/lib/hoc_ky/chang";
import { GIAI_DOAN, type GiaiDoan } from "../src/lib/hoc_ky/giai_doan";
import vi from "../messages/vi.json";

const t = coGiu(createTranslator({ locale: "vi", messages: vi, namespace: "hocKy" } as never) as unknown as (k: string) => string).long;
const dung = (phase: GiaiDoan, vai: "hocSinh" | "giaoVien", daNop?: boolean) =>
  renderToStaticMarkup(createElement(ChangHocKy, { phase, t, vai, daNop }));
const trangThai = (h: string) => [...h.matchAll(/data-state="(\w+)"/g)].map((m) => m[1]);

describe("NH6: chặng của một học kỳ", () => {
  it("mỗi giai đoạn rơi vào đúng một chặng, chặng không bao giờ lùi", () => {
    let truoc = 0;
    for (const g of GIAI_DOAN) {
      const c = changCua(g);
      expect(c).toHaveLength(CHANG.length);
      const dang = c.filter((x) => x.trangThai === "current");
      expect(dang.length).toBe(g === "ARCHIVED" ? 0 : 1);
      const xong = c.filter((x) => x.trangThai === "done").length;
      expect(xong).toBeGreaterThanOrEqual(truoc);
      truoc = xong;
    }
  });

  it("học sinh thấy bốn chặng và việc cần làm khi cổng mở", () => {
    const h = dung("OPEN", "hocSinh", false);
    expect(trangThai(h)).toEqual(["current", "todo", "todo", "todo"]);
    expect(h).toContain(vi.hocKy.tienTrinh.chonNop);
    expect(h).not.toContain(vi.hocKy.tienTrinh.chang.chuanBi);
    expect(dung("OPEN", "hocSinh", true)).toContain(vi.hocKy.tienTrinh.daNop);
  });

  it("chưa nộp khi cổng đã đóng thì không được đánh dấu xong", () => {
    const h = dung("CLOSED", "hocSinh", false);
    expect(trangThai(h)).toEqual(["miss", "current", "todo", "todo"]);
    expect(h).toContain(vi.hocKy.tienTrinh.chuaNop);
    expect(trangThai(dung("CLOSED", "hocSinh", true))).toEqual(["done", "current", "todo", "todo"]);
  });

  it("trang không đọc phiếu thì không nói đã nộp hay chưa", () => {
    const h = dung("PUBLISHED", "hocSinh");
    expect(trangThai(h)).toEqual(["done", "done", "current", "todo"]);
    expect(h).not.toContain(vi.hocKy.tienTrinh.chuaNop);
    expect(h).not.toContain(vi.hocKy.tienTrinh.daNop);
  });

  it("chưa mở cổng thì chặng Đăng ký ghi Chưa mở; giáo viên thấy đủ năm chặng", () => {
    expect(dung("SETUP", "hocSinh", false)).toContain(vi.hocKy.tienTrinh.chuaMo);
    expect(trangThai(dung("SETUP", "giaoVien"))).toEqual(["current", "todo", "todo", "todo", "todo"]);
    expect(trangThai(dung("ARCHIVED", "giaoVien"))).toEqual(["done", "done", "done", "done", "done"]);
  });

  it("trạng thái có chữ cho trình đọc màn hình, đúng một chặng aria-current", () => {
    const h = dung("ALLOCATED", "giaoVien");
    expect(h.match(/aria-current="step"/g)).toHaveLength(1);
    expect(h).toContain(vi.hocKy.tienTrinh.xong);
    expect(h).toContain(vi.hocKy.tienTrinh.dang);
  });
});

describe("NH6: vạch bước của phiếu nằm ở thanh nút", () => {
  it("chỉ có một vạch, đứng giữa «Quay lại» và nút đi tiếp", () => {
    const f = readFileSync("src/components/dang_ky/DangKyForm.tsx", "utf8");
    expect(f.match(/<VachBuoc /g)).toHaveLength(1);
    const thanh = f.slice(f.indexOf('<div className="action-bar">'));
    expect(thanh.indexOf('t.giu("quayLai")')).toBeLessThan(thanh.indexOf("<VachBuoc "));
    expect(thanh.indexOf("<VachBuoc ")).toBeLessThan(thanh.indexOf('t.giu("tiep")'));
  });
});
