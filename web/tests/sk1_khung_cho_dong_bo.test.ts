import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { chuGia, docHinh, type Nut } from "../src/lib/giao_dien/hinh_khung";
import { HINH_TRANG } from "../src/lib/giao_dien/hinh_trang";
import { KHUNG } from "../src/lib/giao_dien/khung_cho";
import { CANH, CHUA_CO_CANH } from "../scripts/soi/canh_khung_cho";

// SK1 (Truong, 2026-12-29): "skeleton nên đồng bộ với các nội dung sẽ được load". Vị trí thật đo trong Chromium: scripts/so-khung-cho.mjs (CI).
vi.mock("next/navigation", () => ({ usePathname: () => "/s/truong-a/ket-qua", useParams: () => ({ org: "truong-a" }), useRouter: () => ({}) }));
vi.mock("next-intl", async (goc) => ({ ...(await goc<object>()), useLocale: () => "vi" }));
vi.mock("@/i18n/dich", () => ({ useTranslations: () => Object.assign((k: string) => k, { giu: (k: string) => k, doan: (f: (t: (k: string) => string) => unknown) => f((k) => k) }) }));

const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
const moi = (n: Nut): Nut[] => [n, ...n.con.flatMap(moi)];
const trang = Object.keys(KHUNG).filter((k) => !CHUA_CO_CANH.includes(k));

describe("SK1: hình khung chờ rút từ trang thật", () => {
  it.each(trang)("%s có cảnh thật và hình riêng, một tên trang", (k) => {
    expect(CANH[k], `thêm cảnh cho ${k} vào scripts/soi/canh_khung_cho.ts`).toBeTruthy();
    expect(HINH_TRANG[k], "chạy node scripts/rut-khung-cho.mjs").toBeTruthy();
    const nut = moi(docHinh(HINH_TRANG[k]));
    expect(nut.filter((n) => n.the === "h1")).toHaveLength(1);
    expect(nut[0].lop).toMatch(/^wrap page\b/);
  });

  it("trang kết quả: mọi kết quả cùng một hình, không lý do, không nhãn, không danh sách chờ", () => {
    const nut = moi(docHinh(HINH_TRANG["s/ket-qua"]));
    for (const n of nut) expect(`${n.the} ${n.lop}`).not.toMatch(/chip|stub|notice|ly-do|rank-n|\bbtn\b/);
    const [a, b] = nut.filter((n) => n.the === "section");
    expect(a).toEqual(b);
  });

  it("hình không mang chữ nào của người dùng: chỉ có thẻ, lớp, kiểu và số", () => {
    for (const h of Object.values(HINH_TRANG)) expect(h.replace(/\{[^}]*\}/g, "")).toMatch(/^[\w.@+*~()'!-]+$/);
  });

  it("đọc đúng ngữ pháp, báo lỗi khi hình sai", () => {
    const n = docHinh("div.a.b(p'12!'+span.kc-hop~2.5x3+li{flex:1 1 auto;max-inline-size:none}('4')*2)");
    expect(n.con.map((c) => c.the)).toEqual(["p", "span", "li", "li"]);
    expect(n.con[0]).toMatchObject({ chu: 12, motDong: true });
    expect(n.con[1].kieu).toEqual({ inlineSize: "min(2.5rem, 100vw - 2 * var(--s-md))", blockSize: "3rem" });
    expect(n.con[2].kieu).toEqual({ flex: "1 1 auto", maxInlineSize: "none" });
    expect(() => docHinh("div(p")).toThrow();
    expect(chuGia(60).length).toBeGreaterThan(55);
  });
});

describe("SK1: khung chờ vẽ ra", () => {
  it("tên trang là chữ thật và đọc được; phần vạch thì inert, ẩn với trình đọc, không có chữ", async () => {
    const { default: KhungChoTrang } = await import("../src/components/trang/KhungChoTrang");
    const h = renderToStaticMarkup(createElement(KhungChoTrang, { ten: { "ketQua.tieuDe": "Kết quả câu lạc bộ" }, nhanTab: {} }));
    expect(h).toContain("<h1>Kết quả câu lạc bộ</h1>");
    expect(h).toMatch(/<div class="hai-cot skel-nhom" inert="" aria-hidden="true">/);
    const vach = h.slice(h.indexOf("hai-cot"), h.indexOf("kc-bao"));
    expect(vach).toContain("skel-chu");
    expect(vach.match(/>[^<>]+</g)).toBeNull(); // không một chữ nào giữa hai thẻ
  });

  it("nội dung về thì tên trang và thanh mục đứng yên, phần còn lại chỉ đậm dần, không trượt", () => {
    const css = doc("src/app/motion.css");
    const cho = css.slice(css.indexOf("@media (prefers-reduced-motion: no-preference)"));
    expect(cho).toMatch(/main > :is\(\.portal, \.khung-cho, \.khung-cong\) \{ animation: none; \}/);
    expect(cho).toMatch(/\.portal:not\(\.khung-cho\) > :not\(\.page-head, \.portal-tabs, \.action-bar, \.crumb\) \{ animation: cm-page-fade 220ms/);
  });

  it("CI đo khung chờ với trang thật", () => {
    expect(doc("../.github/workflows/web.yml")).toContain("node scripts/so-khung-cho.mjs scripts/soi/out");
  });
});
