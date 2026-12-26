// @vitest-environment jsdom
// AV1 (ASVS 3.5.3): nhận dòng danh sách của email đã xác minh bằng Server Action (POST), không phải lúc mở trang (GET).
import { readFileSync } from "node:fs";
import { act, createElement, type ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import en from "../messages/en.json";
import vi_ from "../messages/vi.json";

const thamGia = vi.fn();
let cong: unknown = null;
const chuyen: unknown[] = [];
let kho: Record<string, string> = {};
const nem = (x: unknown) => { chuyen.push(x); throw new Error("chuyen"); };

vi.mock("next/headers", () => ({ cookies: async () => ({ get: (k: string) => (k in kho ? { value: kho[k] } : undefined) }) }));
vi.mock("next-intl/server", () => ({ getLocale: async () => "vi" }));
vi.mock("next/navigation", () => ({ redirect: (u: string) => nem(u) }));
vi.mock("@/i18n/navigation", () => ({ redirect: ({ href }: { href: unknown }) => nem(href), getPathname: ({ href }: { href: string }) => href, Link: () => null }));
vi.mock("@/i18n/dich", () => ({ useTranslations: () => Object.assign((k: string) => k, { giu: (k: string) => k, doan: () => null }) }));
vi.mock("@/lib/seo", () => ({ privateMetadata: () => ({}) }));
vi.mock("@/components/SignInForm", () => ({ default: () => null }));
vi.mock("@/lib/auth/session", () => ({ currentUser: async () => ({ email: "a@t.test", portal: cong }) }));
vi.mock("@/lib/auth/phien", () => ({ layPhien: async () => ({ rest: {}, uid: "u", token: "t" }) }));
vi.mock("@/lib/thanh_vien/du_lieu", async (goc) => ({ ...(await goc<object>()), thamGia: (...x: unknown[]) => thamGia(...x) }));

const { default: Trang } = await import("@/app/[locale]/sign-in/page");
const { nhanDanhSachAction } = await import("@/app/[locale]/sign-in/nhan_actions");
const { default: NhanDanhSach } = await import("@/components/auth/NhanDanhSach");
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mo = (sp: Record<string, string> = {}) => Trang({ searchParams: Promise.resolve(sp) }) as unknown as Promise<{ props: { nhan?: boolean; signedInEmail: string } }>;
const kq = (vao: { status: string }[]) => ({ ok: true, data: { vao }, errors: [] });
const chay = (p: Promise<unknown>) => p.catch(() => undefined);
const form = () => { const f = new FormData(); f.set("locale", "vi"); return f; };

beforeEach(() => { thamGia.mockReset(); chuyen.length = 0; cong = null; kho = {}; });

describe("mở trang đăng nhập (GET)", () => {
  it("không nhận gì cả; người chưa có cổng được một biểu mẫu nhận danh sách", async () => {
    const t = await mo();
    expect(t.props).toMatchObject({ signedInEmail: "a@t.test", nhan: true });
    expect(thamGia).not.toHaveBeenCalled();
  });
  it("đã thử rồi mà rỗng: chỉ còn lời báo chưa thuộc trường nào, không gửi nữa", async () => {
    expect((await mo({ da_nhan: "1" })).props.nhan).toBe(false);
    expect(thamGia).not.toHaveBeenCalled();
  });
  it("còn mã mời đã nhớ thì sang trang Tham gia trước", async () => {
    kho = { "__Host-cm_ma_moi": "ABCDE12345" };
    await chay(mo());
    expect(chuyen).toEqual(["/join"]);
  });
});

describe("ô trạng thái lúc đang tìm trường", () => {
  const ve = async (sp: Record<string, string> = {}) => {
    const hop = document.createElement("div");
    hop.innerHTML = renderToStaticMarkup((await mo(sp)) as unknown as ReactElement);
    return hop.querySelector('[role="status"]')!;
  };
  it("đang gửi: có JS thấy câu đang tìm, không JS thấy câu chưa thuộc trường nào, cùng một ô", async () => {
    const o = await ve();
    expect(o.querySelector(".khi-co-js")?.textContent).toBe("nhanDanhSach.dang");
    expect(o.querySelector(".khi-khong-js")?.textContent).toBe("noSchool");
  });
  it("đã thử xong: chỉ còn câu chưa thuộc trường nào", async () => {
    expect((await ve({ da_nhan: "1" })).textContent).toBe("noSchool");
  });
  it("CSS xếp hai câu chồng một chỗ và chọn theo việc có JS", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    expect(css).toContain(".cho-tim > * { grid-area: 1 / 1; }");
    expect(css).toContain(".cho-tim > .khi-khong-js { visibility: hidden; }");
    expect(css).toContain("@media (scripting: none)");
  });
});

describe("gửi biểu mẫu (POST)", () => {
  it("nhận được trường: về trang đăng nhập để vào cổng", async () => {
    thamGia.mockResolvedValue(kq([{ status: "active" }]));
    await chay(nhanDanhSachAction(form()));
    expect(thamGia).toHaveBeenCalledWith({}, null);
    expect(chuyen).toEqual(["/sign-in"]);
  });
  it("không có gì hoặc lỗi: đánh dấu đã thử", async () => {
    for (const r of [kq([]), { ok: false, data: null, errors: [{ code: "x", params: {} }] }]) {
      chuyen.length = 0;
      thamGia.mockResolvedValue(r);
      await chay(nhanDanhSachAction(form()));
      expect(chuyen).toEqual(["/sign-in?da_nhan=1"]);
    }
  });
});

describe("biểu mẫu trong trình duyệt", () => {
  it("tự gửi đúng một lần, nút vẫn còn cho máy không chạy JS", async () => {
    const gui = vi.spyOn(HTMLFormElement.prototype, "requestSubmit").mockImplementation(() => {});
    const hop = document.body.appendChild(document.createElement("div"));
    const goc = createRoot(hop);
    act(() => goc.render(createElement(NhanDanhSach, { locale: "vi" })));
    act(() => goc.render(createElement(NhanDanhSach, { locale: "vi" })));
    expect(gui).toHaveBeenCalledTimes(1);
    expect(hop.querySelector('button[type="submit"]')).not.toBeNull();
    act(() => goc.unmount());
    gui.mockRestore();
  });
  it.each([["vi", vi_], ["en", en]] as const)("câu chữ %s không có dấu chấm than", (_n, m) => {
    const c = (m as unknown as { auth: { nhanDanhSach: Record<string, string> } }).auth.nhanDanhSach;
    for (const k of ["dang", "nut"]) { expect(c[k]).toBeTruthy(); expect(c[k]).not.toContain("!"); }
  });
});
