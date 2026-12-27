import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PortalTabs from "../src/components/PortalTabs";
import { tabGiaoVien, tabHocSinh, tabQuanTri } from "../src/lib/portal/tab_cong";
import vi from "../messages/vi.json";
import en from "../messages/en.json";

const dich = (m: Record<string, unknown>) => (k: string) => k.split(".").reduce<unknown>((o, p) => (o as Record<string, unknown>)[p], m) as string;

describe("mục trong cổng (UI3)", () => {
  it("học sinh: Câu lạc bộ | Thử thách, đúng một mục hiện tại, tiếng Anh có /en", () => {
    const m = tabHocSinh("vi", "thpt-a", "thuThach", dich(vi.congTab));
    expect(m.map((x) => [x.href, x.nhan, x.hienTai])).toEqual([["/s/thpt-a", "Câu lạc bộ", false], ["/s/thpt-a/thu-thach", "Thử thách", true]]);
    expect(tabHocSinh("en", "thpt-a", "dangKy", dich(en.congTab))[0].href).toBe("/en/s/thpt-a");
  });
  it("giáo viên và quản trị trỏ đúng trang", () => {
    expect(tabGiaoVien("vi", "x", "clb", dich(vi.congTab)).map((m) => m.href)).toEqual(["/t/x", "/t/x/thu-thach"]);
    const id = "00000000-0000-0000-0000-000000000001";
    expect(tabQuanTri("en", "x", id, "tienDo", dich(en.congTab)).map((m) => [m.href, m.hienTai])).toEqual([[`/en/a/x/hoc-ky/${id}`, false], [`/en/a/x/hoc-ky/${id}/tien-do`, true]]);
  });
  it("nav có nhãn, chỉ mục hiện tại có aria-current", () => {
    const h = renderToStaticMarkup(createElement(PortalTabs, { nhanVung: "Các mục", muc: tabGiaoVien("vi", "x", "thuThach", dich(vi.congTab)) }));
    expect(h).toContain('aria-label="Các mục"');
    expect((h.match(/aria-current="page"/g) ?? []).length).toBe(1);
    // BT2: mỗi mục có hình đứng trước chữ.
    expect(h).toMatch(/aria-current="page"[^>]*><svg class="hinh-di"[^>]*><path [^>]*><\/path><\/svg>Thử thách</);
  });
});
