// @vitest-environment jsdom
// AV1 (ASVS 7.5.2, 7.4.3): người dùng xem các phiên đang mở và đóng được, sau khi vừa đăng nhập lại.
import { type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const BAY = new Date("2026-12-26T12:00:00Z");
const phut = (p: number) => new Date(BAY.getTime() - p * 60_000).toISOString();
const UA = "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
let hienTai = { id: "s1", token: "bi-mat-1", createdAt: phut(3), updatedAt: phut(1), userAgent: UA };
const KHAC = { id: "s2", token: "bi-mat-2", createdAt: phut(9000), updatedAt: phut(100), userAgent: "node" };

const auth = {
  getSession: vi.fn(async () => ({ data: { session: hienTai }, error: null })),
  listSessions: vi.fn(async () => ({ data: [KHAC, hienTai], error: null })),
  revokeSession: vi.fn(async () => ({ data: {}, error: null as unknown })),
  revokeOtherSessions: vi.fn(async () => ({ data: {}, error: null as unknown })),
};
const chuyen: unknown[] = [];
const nem = (x: unknown) => { chuyen.push(x); throw new Error("chuyen"); };
vi.mock("server-only", () => ({}));
// Trang đọc qua lời gọi trực tiếp (bỏ qua Set-Cookie); Server Action đi qua SDK.
const doc = { phienHienTai: vi.fn(async () => hienTai as typeof hienTai | null), dsPhien: vi.fn(async () => [KHAC, hienTai] as typeof KHAC[] | null) };
vi.mock("@/lib/auth/phien_dich_vu", () => ({ phienHienTai: () => doc.phienHienTai(), dsPhien: () => doc.dsPhien() }));
vi.mock("@/lib/auth/neon", () => ({ neonAuth: () => auth }));
vi.mock("next-intl/server", () => ({ getLocale: async () => "vi" }));
vi.mock("next/navigation", () => ({ redirect: (u: string) => nem(u) }));
vi.mock("@/i18n/navigation", () => ({ redirect: ({ href }: { href: unknown }) => nem(href), getPathname: ({ href }: { href: string }) => href, Link: () => null }));
vi.mock("@/i18n/dich", () => ({ useTranslations: () => Object.assign((k: string) => k, { giu: (k: string) => k, ghep: () => "" }) }));
vi.mock("@/lib/seo", () => ({ privateMetadata: () => ({}) }));

const { tenThietBi, vuaDangNhap } = await import("@/lib/auth/phien_mo");
const { default: Trang } = await import("@/app/[locale]/sessions/page");
const { dongPhienAction, dongPhienKhacAction } = await import("@/app/[locale]/sessions/actions");

const ve = async (sp: Record<string, string> = {}) => {
  const hop = document.createElement("div");
  hop.innerHTML = renderToStaticMarkup((await Trang({ searchParams: Promise.resolve(sp) })) as ReactElement);
  return hop;
};
const form = (id?: string) => { const f = new FormData(); f.set("locale", "vi"); if (id) f.set("id", id); return f; };
const chay = (p: Promise<unknown>) => p.catch(() => undefined);

beforeEach(() => {
  vi.useFakeTimers({ now: BAY, toFake: ["Date"] });
  hienTai = { ...hienTai, createdAt: phut(3) };
  chuyen.length = 0;
  vi.clearAllMocks();
});

describe("phiên đang mở", () => {
  it("lời báo đã đóng (en) nói khoảng 15 phút", async () => {
    const m = (await import("../messages/en.json")).default;
    expect(m.phienMo.daDong).toContain("15");
  });
  it("lời báo đã đóng (vi) nói khoảng 15 phút", async () => {
    const m = (await import("../messages/vi.json")).default;
    expect(m.phienMo.daDong).toContain("15");
  });
  it("tên thiết bị chỉ lấy loại trình duyệt và hệ điều hành", () => {
    expect(tenThietBi(UA)).toBe("Chrome, Windows");
    expect(tenThietBi("node")).toBeNull();
    expect(tenThietBi(undefined)).toBeNull();
  });
  it("vừa đăng nhập là trong 15 phút", () => {
    expect(vuaDangNhap(phut(14), BAY)).toBe(true);
    expect(vuaDangNhap(phut(16), BAY)).toBe(false);
    expect(vuaDangNhap("hong", BAY)).toBe(false);
  });
  it("trang không lộ token; phiên này đứng đầu và không có nút đóng", async () => {
    const h = await ve();
    expect(h.innerHTML).not.toContain("bi-mat");
    const dong = [...h.querySelectorAll("li")];
    expect(dong).toHaveLength(2);
    expect(dong[0].textContent).toContain("phienNay");
    expect(dong[0].querySelector("button")).toBeNull();
    expect(dong[1].querySelector('input[name="id"]')?.getAttribute("value")).toBe("s2");
    expect(h.querySelectorAll("button.btn-primary")).toHaveLength(1);
  });
  it("không nhận ra thiết bị thì chỉ có giờ đăng nhập, không có dòng thiết bị", async () => {
    const dong = [...(await ve()).querySelectorAll("li")];
    expect(dong[0].querySelector(".notice-text")?.textContent).toBe("Chrome, Windows");
    expect(dong[1].querySelector(".notice-text")?.textContent).toBe("tu");
    expect(dong[1].textContent).not.toContain("thietBiLa");
  });
  it("đăng nhập đã lâu thì không hỏi danh sách (dịch vụ từ chối phiên cũ), chỉ nhắc đăng nhập lại", async () => {
    hienTai = { ...hienTai, createdAt: phut(60 * 30) };
    const h = await ve();
    expect(doc.dsPhien).not.toHaveBeenCalled();
    expect(h.querySelector("li, button")).toBeNull();
    expect(h.textContent).toContain("dangNhapLai");
    expect(h.querySelector('[role="alert"]')).toBeNull();
  });
  it("vừa đăng nhập mà dịch vụ không trả danh sách thì báo lỗi đọc", async () => {
    doc.dsPhien.mockResolvedValueOnce(null);
    const h = await ve();
    expect(h.querySelector('[role="alert"]')?.textContent).toBe("loiDoc");
  });
  it("không còn phiên thì sang trang đăng nhập", async () => {
    doc.phienHienTai.mockResolvedValueOnce(null);
    await chay(ve());
    expect(chuyen).toEqual(["/sign-in"]);
  });
  it("đóng một phiên: tra token ở máy chủ theo mã phiên", async () => {
    await chay(dongPhienAction(form("s2")));
    expect(auth.revokeSession).toHaveBeenCalledWith({ token: "bi-mat-2" });
    expect(chuyen).toEqual(["/sessions?kq=xong"]);
  });
  it("mã lạ hoặc mã của chính phiên này thì không đóng gì", async () => {
    for (const id of ["s9", "s1"]) await chay(dongPhienAction(form(id)));
    expect(auth.revokeSession).not.toHaveBeenCalled();
  });
  it("đăng nhập đã lâu thì cả hai hành động đều từ chối", async () => {
    hienTai = { ...hienTai, createdAt: phut(60) };
    await chay(dongPhienAction(form("s2")));
    await chay(dongPhienKhacAction(form()));
    expect(auth.revokeSession).not.toHaveBeenCalled();
    expect(auth.revokeOtherSessions).not.toHaveBeenCalled();
    expect(chuyen).toEqual(["/sessions", "/sessions"]);
  });
  it("đóng mọi phiên khác; lỗi thì báo lỗi", async () => {
    await chay(dongPhienKhacAction(form()));
    auth.revokeOtherSessions.mockResolvedValueOnce({ data: {}, error: { m: 1 } });
    await chay(dongPhienKhacAction(form()));
    expect(chuyen).toEqual(["/sessions?kq=xong", "/sessions?kq=loi"]);
  });
});
