import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const doc = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

describe("LG13: tên dài được đủ bề ngang trên điện thoại", () => {
  it.each([
    ["components/danh_sach/DanhSachXepView.tsx", 2],
    ["app/[locale]/t/[org]/lop/page.tsx", 1],
    ["app/[locale]/t/[org]/thu-thach/[club]/ket-qua/page.tsx", 1],
    ["app/[locale]/a/[org]/hoc-ky/[term]/doi-cho/page.tsx", 1],
    ["app/[locale]/a/[org]/hoc-ky/[term]/danh-sach-cho/page.tsx", 1],
  ])("%s: cột phụ ẩn ở khung hẹp thì nội dung của nó nằm dưới tên", (p, n) => {
    const s = doc(p);
    expect(s.match(/ten-phu chi-hep/g)?.length ?? 0).toBeGreaterThanOrEqual(n);
    const th = s.match(/<th[^>]*an-hep/g)?.length ?? 0, td = s.match(/<td[^>]*an-hep/g)?.length ?? 0;
    expect(th).toBeGreaterThan(0);
    expect(td).toBe(th);
  });
  it("cột chỉ ẩn theo bề ngang màn hình, nên bản in khổ A4 vẫn đủ cột", () => {
    expect(doc("app/globals.css")).toMatch(/@media \(max-width: 40rem\) \{[^}]*\.an-hep/);
  });
});

describe("LG14: thanh bên gấp và mở", () => {
  const s = doc("components/trang/KhungBen.tsx");
  it("nút báo trạng thái và dùng tên có sẵn, không thêm chữ mới", () => {
    expect(s).toContain("aria-expanded={!dangGap}");
    expect(s).toContain('aria-label={t("qtNhan")}');
  });
  it("không ghi cookie hay bộ nhớ trình duyệt: trang quyền riêng tư kể tên từng thứ được lưu", () => {
    expect(s).not.toMatch(/document\.cookie|localStorage|sessionStorage|cookieStore|indexedDB/);
  });
  it("tên mục chỉ thu nhỏ khỏi mắt nhìn, trình đọc màn hình vẫn đọc được", () => {
    const css = doc("app/globals.css").split("\n").filter((d) => d.includes(".ben-gap"));
    expect(css.length).toBeGreaterThan(3);
    expect(css.join("\n")).not.toMatch(/display: none|visibility: hidden/);
  });
});
