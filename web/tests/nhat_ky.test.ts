import { createElement } from "react";
import { coGiu } from "../src/i18n/giu_cho";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import NhatKyBang from "../src/components/nhat_ky/NhatKyBang";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { Rest } from "../src/lib/db/rest";
import { CO_TRANG, docBoLoc, docNhatKy, dungTruyVan, gioVnDayDu, hrefTrang, rutMa, soSanh, type DongNhatKy } from "../src/lib/nhat_ky/nhat_ky";

const ORG = "11111111-1111-1111-1111-111111111111";
const loc0 = { action: "", tu: "", den: "", trang: 1 };

describe("docBoLoc", () => {
  it("mặc định", () => expect(docBoLoc({})).toEqual(loc0));
  it("nhận giá trị hợp lệ", () => expect(docBoLoc({ action: "update", tu: "2026-12-01", den: "2026-12-31", trang: "3" })).toEqual({ action: "update", tu: "2026-12-01", den: "2026-12-31", trang: 3 }));
  it("bỏ giá trị sai mà không lỗi", () => {
    expect(docBoLoc({ action: "x=1&y", tu: "2026-13-40", den: "hôm qua", trang: "-2" })).toEqual(loc0);
    expect(docBoLoc({ tu: "2026-02-30", trang: "1.5" })).toEqual(loc0);
    expect(docBoLoc({ trang: "1001" }).trang).toBe(1);
    expect(docBoLoc({ trang: "1000" }).trang).toBe(1000);
  });
  it("mảng (tham số lặp) bị bỏ", () => expect(docBoLoc({ action: ["a", "b"], trang: ["2"] })).toEqual(loc0));
});

describe("dungTruyVan", () => {
  it("mới nhất trước, 51 dòng, trang 1", () => {
    const q = dungTruyVan(ORG, loc0);
    expect(q).toContain(`org_id=eq.${ORG}`);
    expect(q).toContain("order=at.desc,id.desc");
    expect(q).toContain(`limit=${CO_TRANG + 1}`);
    expect(q).toContain("offset=0");
    expect(q).not.toContain("action=");
    expect(q).not.toContain("at=");
  });
  it("trang 3 bỏ 100 dòng", () => expect(dungTruyVan(ORG, { ...loc0, trang: 3 })).toContain("offset=100"));
  it("lọc hành động và ngày theo giờ Việt Nam, ngày cuối tính cả ngày", () => {
    const q = dungTruyVan(ORG, { action: "update", tu: "2026-12-01", den: "2026-12-31", trang: 1 });
    expect(q).toContain("action=eq.update");
    expect(q).toContain(`at=gte.${encodeURIComponent("2026-12-01T00:00:00+07:00")}`);
    expect(q).toContain(`at=lt.${encodeURIComponent("2027-01-01T00:00:00+07:00")}`);
    expect(q).toContain("%2B07%3A00");
  });
});

describe("hrefTrang", () => {
  it("giữ bộ lọc, trang 1 không có tham số trang", () => {
    expect(hrefTrang("/a/x/nhat-ky", loc0, 1)).toBe("/a/x/nhat-ky");
    expect(hrefTrang("/a/x/nhat-ky", { ...loc0, action: "delete", tu: "2026-12-01" }, 2)).toBe("/a/x/nhat-ky?action=delete&tu=2026-12-01&trang=2");
  });
});

describe("soSanh", () => {
  it("insert: mọi cột là thêm, xếp theo tên", () => {
    expect(soSanh(null, { name: "A", id: 1 })).toEqual([
      { khoa: "id", kieu: "them", truoc: "", sau: "1" },
      { khoa: "name", kieu: "them", truoc: "", sau: "A" },
    ]);
  });
  it("delete: mọi cột là xóa", () => expect(soSanh({ a: "x" }, null)).toEqual([{ khoa: "a", kieu: "xoa", truoc: "x", sau: "" }]));
  it("update: chỉ cột khác nhau", () => {
    expect(soSanh({ a: 1, b: "x", c: { k: 1 } }, { a: 1, b: "y", c: { k: 2 } })).toEqual([
      { khoa: "b", kieu: "doi", truoc: "x", sau: "y" },
      { khoa: "c", kieu: "doi", truoc: '{"k":1}', sau: '{"k":2}' },
    ]);
  });
  it("giống hệt thì rỗng; null thành giá trị là đổi", () => {
    expect(soSanh({ a: 1 }, { a: 1 })).toEqual([]);
    expect(soSanh({ a: null }, { a: "x" })).toEqual([{ khoa: "a", kieu: "doi", truoc: "null", sau: "x" }]);
  });
  it("giá trị dài bị cắt", () => expect(soSanh(null, { a: "x".repeat(500) })[0].sau.length).toBe(161));
  it("đầu vào không phải đối tượng coi như rỗng", () => expect(soSanh([1], "x")).toEqual([]));
});

describe("định dạng", () => {
  it("giờ Việt Nam đầy đủ", () => expect(gioVnDayDu("2026-12-12T18:30:05Z")).toBe("13/12/2026 01:30:05"));
  it("chuỗi hỏng", () => expect(gioVnDayDu("x")).toBe(""));
  it("rút mã", () => {
    expect(rutMa("abcdef12-0000")).toBe("abcdef12");
    expect(rutMa(null)).toBe("");
  });
});

const dong = (i: number, o: Partial<DongNhatKy> = {}): DongNhatKy => ({
  id: i, actor_id: "abcdef12-3456", action: "update", entity: "term", entity_id: "e1", before: { phase: "SETUP" }, after: { phase: "OPEN" }, at: "2026-12-12T01:00:00Z", ...o,
});

describe("docNhatKy: chỉ đọc, phân trang", () => {
  function gia(n: number) {
    const goi: { url: string; method: string }[] = [];
    const f = (async (url: string, init: RequestInit) => {
      goi.push({ url, method: String(init.method) });
      return new Response(JSON.stringify(Array.from({ length: n }, (_, i) => dong(i + 1))), { status: 200 });
    }) as unknown as typeof fetch;
    return { rest: new Rest({ url: "https://x.test/db" }, "tok", f), goi };
  }
  it("đúng 50 dòng: không có trang sau", async () => {
    const { rest, goi } = gia(50);
    const r = await docNhatKy(rest, ORG, loc0);
    expect(r.data?.dong).toHaveLength(50);
    expect(r.data?.coTrangSau).toBe(false);
    expect(goi.map((g) => g.method)).toEqual(["GET"]);
    expect(goi[0].url).toContain("/rest/v1/audit_log?");
  });
  it("51 dòng: cắt còn 50 và có trang sau", async () => {
    const { rest } = gia(51);
    const r = await docNhatKy(rest, ORG, loc0);
    expect(r.data?.dong).toHaveLength(50);
    expect(r.data?.coTrangSau).toBe(true);
  });
  it("lỗi quyền được trả nguyên", async () => {
    const rest = new Rest({ url: "https://x.test/db" }, "tok", (async () => new Response("{}", { status: 403 })) as unknown as typeof fetch);
    const r = await docNhatKy(rest, ORG, loc0);
    expect(r.ok).toBe(false);
    expect(r.errors[0].code).toBe("khong_du_quyen");
  });
});

type Msg = Record<string, unknown>;
const tra = (m: Msg, khoa: string) => khoa.split(".").reduce<unknown>((o, k) => (o as Msg | undefined)?.[k], m) as string | undefined;
function dich(m: Msg) {
  return {
    tx: coGiu((k: string, p?: Record<string, string | number>) => {
      const s = tra(m, k);
      if (s === undefined) throw new Error(`thiếu khóa nhatKy.${k}`);
      return Object.entries(p ?? {}).reduce((a, [kk, v]) => a.replace(`{${kk}}`, String(v)), s);
    }).long,
    coMa: (k: string) => tra(m, k) !== undefined,
  };
}

describe("giao diện", () => {
  for (const [ten, m] of [["vi", vi.nhatKy], ["en", en.nhatKy]] as const) {
    const d = dich(m as Msg);
    const ve = (ds: DongNhatKy[], o: Partial<{ loc: typeof loc0; sau: boolean; truoc: string | null }> = {}) =>
      renderToStaticMarkup(createElement(NhatKyBang, { dong: ds, loc: o.loc ?? loc0, coTrangSau: o.sau ?? false, hrefTruoc: o.truoc ?? null, hrefSau: "/a/x/nhat-ky?trang=2", ...d }));
    it(`${ten}: bộ lọc là biểu mẫu GET, giữ giá trị đang lọc`, () => {
      const h = ve([dong(1)], { loc: { action: "delete", tu: "2026-12-01", den: "", trang: 1 } });
      expect(h).toContain('method="get"');
      expect(h).toContain('name="action"');
      expect(h).toContain('name="tu"');
      expect(h).toContain('name="den"');
      expect(h).toContain('value="2026-12-01"');
      expect(h).not.toContain("<textarea");
    });
    it(`${ten}: hiện sự khác biệt, không có nút ghi nào`, () => {
      const h = ve([dong(1)]);
      expect(h).toContain(`<strong>${m.cot.phase}</strong>`);
      expect(h).toContain("<code>SETUP</code>");
      expect(h).toContain("<code>OPEN</code>");
      expect(h).toContain("12/12/2026 08:00:00");
      expect(h).not.toContain('method="post"');
      expect(h).not.toContain("<button type=\"button\"");
    });
    it(`${ten}: hành động lạ hiện nguyên mã; không người làm là hệ thống`, () => {
      const h = ve([dong(1, { action: "hanh_dong_moi", entity: "bang_moi", actor_id: null })]);
      expect(h).toContain("hanh_dong_moi");
      expect(h).toContain("bang_moi");
      expect(h).toContain((m as Msg & { heThong: string }).heThong);
    });
    it(`${ten}: trống thì báo trống; nút trang`, () => {
      expect(ve([])).toContain((m as Msg & { trong: string }).trong);
      const h = ve([dong(1)], { sau: true, truoc: "/a/x/nhat-ky", loc: { ...loc0, trang: 2 } });
      expect(h).toContain('href="/a/x/nhat-ky?trang=2"');
      expect(h).toContain('href="/a/x/nhat-ky"');
      expect(ve([dong(1)])).not.toContain("trang=2");
    });
  }
});
