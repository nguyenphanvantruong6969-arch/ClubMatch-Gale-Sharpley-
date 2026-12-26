// AV1: dùng mã mời đã nhớ bằng nút trên trang Tham gia (POST), không còn đường GET tự dùng mã.
import { existsSync, readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

const kho = new Map<string, string>();
const chuyen: string[] = [];
let phien: unknown = { loi: "canDangNhap" };
let ketQua: unknown = { ok: true, data: { vao: [{ org: "o", role: "student", status: "active" }] }, errors: [] };

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (k: string) => (kho.has(k) ? { value: kho.get(k)! } : undefined),
    set: (k: string, v: string, o: { maxAge?: number }) => void (o.maxAge === 0 ? kho.delete(k) : kho.set(k, v)),
    delete: (k: string) => void kho.delete(k),
  }),
}));
vi.mock("next/navigation", () => ({ redirect: (u: string) => { chuyen.push(u); throw new Error("chuyen"); } }));
vi.mock("@/i18n/navigation", () => ({ getPathname: ({ href }: { href: string }) => href }));
vi.mock("@/lib/auth/phien", () => ({ layPhien: async () => phien }));
vi.mock("@/lib/thanh_vien/du_lieu", async (goc) => ({ ...(await goc<object>()), thamGia: async () => ketQua }));

const { nhoMaRoiDangNhap, quenMaNhoAction, thamGiaAction } = await import("@/app/[locale]/join/actions");
const form = (ma: string) => { const f = new FormData(); f.set("locale", "vi"); f.set("ma", ma); return f; };
const chay = (p: Promise<unknown>) => p.catch(() => undefined);
const MA = "ABCDE12345";

beforeEach(() => { kho.clear(); chuyen.length = 0; phien = { loi: "canDangNhap" }; });

describe("mã mời đã nhớ", () => {
  it("giữ qua lượt đăng nhập (kể cả Google): chưa đăng nhập thì nhớ trong cookie, không đưa lên địa chỉ", async () => {
    await chay(nhoMaRoiDangNhap(form(MA)));
    expect(kho.get("__Host-cm_ma_moi")).toBe(MA);
    expect(chuyen).toEqual(["/sign-in"]);
  });

  it("chưa đăng nhập thì không quên; đăng nhập rồi, trang đã cầm mã thì quên để không vòng lại", async () => {
    kho.set("__Host-cm_ma_moi", MA);
    await quenMaNhoAction();
    expect(kho.has("__Host-cm_ma_moi")).toBe(true);
    phien = { rest: {}, uid: "u", token: "t" };
    await quenMaNhoAction();
    expect(kho.size).toBe(0);
  });

  it("tham gia hỏng thì mã còn ở ô nhập (sau #, không trong query)", async () => {
    phien = { rest: {}, uid: "u", token: "t" };
    ketQua = { ok: false, data: null, errors: [{ code: "ma_moi_het_han", params: {} }] };
    await chay(thamGiaAction(form(MA)));
    expect(chuyen).toEqual([`/join?loi=ma_moi_het_han#ma=${MA}`]);
    ketQua = { ok: true, data: { vao: [{ org: "o", role: "student", status: "active" }] }, errors: [] };
  });

  it("trang đăng nhập đưa người còn mã nhớ (có cổng hay chưa) tới trang Tham gia, không kèm mã", () => {
    const s = readFileSync("src/app/[locale]/sign-in/page.tsx", "utf-8");
    expect(s).not.toContain("dung-ma");
    expect(s).not.toContain("query: { ma }");
    expect(s.indexOf('href: "/join"')).toBeGreaterThan(0);
    expect(s.indexOf('href: "/join"')).toBeLessThan(s.indexOf("const portal = user?.portal"));
  });

  it("trang Tham gia điền mã từ cookie và quên nó khi đã đăng nhập; đường GET cũ đã gỡ", () => {
    const s = readFileSync("src/app/[locale]/join/page.tsx", "utf-8");
    expect(s).toContain("docMaNho(");
    expect(s).toMatch(/daDangNhap && maNho[^\n]*<QuenMaNho \/>/);
    expect(existsSync("src/app/api/moi/dung-ma/route.ts")).toBe(false);
    expect(existsSync("src/lib/thanh_vien/dung_ma.ts")).toBe(false);
  });
});
