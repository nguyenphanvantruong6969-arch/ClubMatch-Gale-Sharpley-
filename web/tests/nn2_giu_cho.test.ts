import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTranslator } from "next-intl";
import ts from "typescript";
import { banDichKia, coGiu, giuChu, type Dich } from "@/i18n/giu_cho";
import { ngayGio } from "@/i18n/ngay_gio";

// NN2 (Truong, 2026-12-25): «các element hay object nên được đồng bộ vị trí cho dù bất cứ ngôn ngữ nào đi nữa».
// Vị trí thật đo bằng Chromium trong scripts/kiem-dung-yen.mjs; ở đây giữ cơ chế và luật "chữ nào hiện trên trang cũng chừa chỗ".
const vi = { chao: "Chào {ten}", luu: "Lưu", giong: "Email", dam: "Có <b>{n}</b> em", chiVi: "Chỉ có tiếng Việt" };
const en = { chao: "Hello {ten}", luu: "Save changes", giong: "Email", dam: "<b>{n}</b> students" };
const dich = (l: "vi" | "en") => {
  const mot = (x: "vi" | "en") => createTranslator({ locale: x, messages: (x === "vi" ? vi : en) as never }) as unknown as Dich;
  return coGiu(mot(l), mot(l === "vi" ? "en" : "vi"), l).long;
};
const ve = (x: ReactNode) => renderToStaticMarkup(createElement("p", null, x));

describe("NN2: ô chữ chừa chỗ cho ngôn ngữ kia", () => {
  it("mỗi ngôn ngữ hiện chữ của mình và mang chữ kia ở thuộc tính, không ở nội dung", () => {
    expect(ve(dich("vi").giu("luu"))).toBe('<p><chu-n data-en="Save changes"><chu-t>Lưu</chu-t></chu-n></p>');
    expect(ve(dich("en").giu("chao", { ten: "An" }))).toBe('<p><chu-n data-vi="Chào An"><chu-t>Hello An</chu-t></chu-n></p>');
  });
  it("chữ giống nhau, hoặc chưa có bản dịch, thì không thêm gì", () => {
    expect(ve(dich("vi").giu("giong"))).toBe("<p>Email</p>");
    expect(ve(dich("vi").giu("chiVi"))).toBe("<p>Chỉ có tiếng Việt</p>");
    expect(giuChu("a", null, "vi")).toBe("a");
  });
  it("câu có chữ đậm vẽ đủ cả bản kia, ẩn", () => {
    expect(ve(dich("vi").giu("dam", { n: 3, b: (c: ReactNode) => createElement("b", null, c) }))).toBe('<p><chu-n data-b="en"><chu-t>Có <b>3</b> em</chu-t><chu-b aria-hidden="true" inert=""><b>3</b> students</chu-b></chu-n></p>');
  });
  it("chữ ghép chạy một lần cho mỗi ngôn ngữ; đoạn có liên kết thì bản kia không đọc, không bấm được", () => {
    expect(ve(dich("vi").ghep((t, l) => `${t("luu")}, ${l}`))).toBe('<p><chu-n data-en="Save changes, en"><chu-t>Lưu, vi</chu-t></chu-n></p>');
    expect(ve(dich("vi").doan((t) => createElement("a", { href: "/x" }, t("luu"))))).toContain('<chu-b aria-hidden="true" inert=""><a href="/x">Save changes</a></chu-b>');
  });
  it("số nhiều theo đúng ngôn ngữ kia", () => {
    const tin = { _kia: { x: { buoi: "{n, plural, one {# session} other {# sessions}}" } } };
    expect((banDichKia(tin, "vi", "x") as (k: string, v: object) => string)("buoi", { n: 1 })).toBe("1 session");
    expect(banDichKia({}, "vi")).toBeNull();
  });
  it("ngày giờ và ô chọn cũng chừa chỗ", () => {
    const ngay = ngayGio("vi", { dateStyle: "long", timeZone: "UTC" });
    expect(ve(ngay.giu("2026-12-25T00:00:00Z"))).toMatch(/<chu-n data-en="[^"]*December[^"]*"><chu-t>25 tháng 12, 2026<\/chu-t><\/chu-n>/);
    expect(ve(dich("vi").chon((t) => [t("luu")]))).toContain('data-chu="Lưu\nSave changes"');
  });
});

/* ---------- Luật cho code mới ---------- */
const GOC = join(__dirname, "../src");
const tep = readdirSync(GOC, { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f)).map((f) => join(GOC, f));
const HAM = /^(use|get)Translations$/;

/** Chữ dịch đặt thẳng trên trang bằng `t("...")` thay vì `t.giu("...")`: [tệp:dòng]. */
function chuTran(f: string): string[] {
  const s = ts.createSourceFile(f, readFileSync(f, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const ten = new Set<string>(), ra: string[] = [];
  const goi = (e: ts.Expression): ts.Expression => (ts.isAwaitExpression(e) || ts.isParenthesizedExpression(e) ? goi(e.expression) : ts.isPropertyAccessExpression(e) && e.name.text === "long" ? goi(e.expression) : e);
  const tim = (n: ts.Node) => {
    if (ts.isVariableDeclaration(n) && n.initializer && ts.isIdentifier(n.name)) {
      const g = goi(n.initializer);
      if ((ts.isCallExpression(g) && ts.isIdentifier(g.expression) && HAM.test(g.expression.text)) || (ts.isIdentifier(g) && ten.has(g.text))) ten.add(n.name.text);
    }
    ts.forEachChild(n, tim);
  };
  tim(s); tim(s);
  const thang = (e: ts.Expression): boolean => {
    if (ts.isParenthesizedExpression(e)) return thang(e.expression);
    if (ts.isConditionalExpression(e)) return thang(e.whenTrue) || thang(e.whenFalse);
    if (ts.isBinaryExpression(e)) return thang(e.right) || (e.operatorToken.kind !== ts.SyntaxKind.AmpersandAmpersandToken && thang(e.left));
    if (ts.isTemplateExpression(e)) return e.templateSpans.some((x) => thang(x.expression));
    return ts.isCallExpression(e) && ts.isIdentifier(e.expression) && ten.has(e.expression.text);
  };
  const di = (n: ts.Node) => {
    // Trong ghep / doan / chon thì `t` là bản của từng ngôn ngữ, cả cụm đã chừa chỗ.
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && /^(ghep|doan|chon)$/.test(n.expression.name.text)) return;
    if (ts.isJsxElement(n)) {
      const mo = n.openingElement, the = mo.tagName.getText(s);
      // <option>, <title> và chữ trong hình không có khung riêng; chữ chỉ dành cho trình đọc màn hình không chiếm chỗ.
      if (/^(option|title|text|script)$/.test(the) || /visually-hidden/.test(mo.attributes.getText(s))) return;
    }
    if (ts.isJsxExpression(n) && n.expression && (ts.isJsxElement(n.parent) || ts.isJsxFragment(n.parent)) && thang(n.expression)) ra.push(`${relative(GOC, f)}:${s.getLineAndCharacterOfPosition(n.getStart(s)).line + 1}`);
    ts.forEachChild(n, di);
  };
  di(s);
  return ra;
}

describe("NN2: code mới cũng giữ chỗ", () => {
  it("hàm dịch lấy từ @/i18n/dich (trình duyệt) hoặc @/i18n/dich_may_chu (máy chủ), không lấy thẳng từ next-intl", () => {
    const sai = tep.filter((f) => !/i18n\/dich(_may_chu)?\.ts$/.test(f) && /import[^;]*\b(use|get)Translations\b[^;]*from "next-intl(\/server)?"/.test(readFileSync(f, "utf8")));
    expect(sai.map((f) => relative(GOC, f))).toEqual([]);
  });
  it("chữ dịch hiện trên trang dùng t.giu, t.ghep hoặc t.doan (DESIGN.md mục 7)", () => {
    expect(tep.filter((f) => f.endsWith(".tsx")).flatMap(chuTran)).toEqual([]);
  });
});
