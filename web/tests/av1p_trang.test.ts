// AV1 (ASVS 2.2.1): mở mọi trang có `params` hay `searchParams` với từng tham số sai dạng, xem giá trị có tới truy vấn hay không.
// Trang chạy với dữ liệu giả "vạn năng" nên đi qua được mọi lời đọc; cổng vai giả chỉ nhận đúng trường của người dùng, như cổng thật.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
/* eslint-disable @typescript-eslint/no-explicit-any */

const UID = "00000000-0000-4000-8000-000000000001";
const DAU = "zzDAUzz";
const XAU = DAU + "'\"<>&;/../";
const gui: string[] = [];
/** Giá trị vạn năng: vừa là mảng một phần tử, vừa là object, vừa là chuỗi, để trang chạy hết mọi lời đọc. */
const van = (): any => {
  const g: any[] = [];
  const p: any = new Proxy(g, { get: (t, k) => {
    if (k === "then") return undefined;
    if (k === Symbol.toPrimitive) return () => "2030-01-05";
    if (k === "toString" || k === "valueOf") return () => "2030-01-05";
    if (k === "length") return 1;
    if (k === Symbol.iterator) return function* () { yield p; };
    if (k === "0") return p;
    // Mã định danh đọc từ CSDL bằng nhau, để trang đi qua được các bước so "cùng trường, cùng học kỳ".
    if (typeof k === "string" && /(^|_)id$/.test(k)) return UID;
    if (typeof k === "string" && k in Array.prototype) return (Array.prototype as any)[k].bind([p]);
    if (typeof k === "string" && k in String.prototype) return (String.prototype as any)[k].bind("2030-01-05");
    return p;
  } });
  g.push(p);
  return p;
};
const chu = (x: unknown): string => { if (typeof x === "string") return x; const da = new Set<unknown>(); try { return JSON.stringify(x, (_k, v) => { if (v && typeof v === "object") { if (da.has(v)) return "~"; da.add(v); } return v; }) ?? ""; } catch { return String(x); } };
const ghi = (...a: unknown[]) => { gui.push(a.map(chu).join(" ")); };
const rest = new Proxy({}, { get: (_t, ten) => (ten === "then" ? undefined : async (...a: unknown[]) => { ghi(ten, ...a); return { ok: true, data: van(), errors: [] }; }) });
// Bản dịch giả: gọi hay đọc thuộc tính nào cũng được.
const dich = (): any => { const f: any = new Proxy(function () {}, { apply: () => dich(), get: (_t, k) => {
  if (k === "then") return undefined;
  if (k === Symbol.toPrimitive || k === "toString") return () => "x";
  if (k === "raw") return () => van();
  return dich();
} }); return f; };
const t: any = dich();
vi.mock("server-only", () => ({}));
vi.mock("@/lib/dong_y/chan", () => ({ chanChuaDongY: async () => {} }));
vi.mock("next/navigation", () => ({ redirect: (u: string) => { throw new Error("CHUYEN " + u); }, notFound: () => { throw new Error("KHONG_CO"); }, permanentRedirect: () => { throw new Error("CHUYEN"); }, usePathname: () => "/", useRouter: () => ({}), useSearchParams: () => new URLSearchParams() }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, getAll: () => [], has: () => false }), headers: async () => new Headers({ host: "site" }) }));
vi.mock("next/server", async (o) => ({ ...(await o() as object), connection: async () => {} }));
vi.mock("next-intl/server", () => ({ getLocale: async () => "vi", getTranslations: async () => t, getMessages: async () => ({}), setRequestLocale: () => {}, getFormatter: async () => ({ dateTime: () => "", number: () => "" }) }));
vi.mock("@/i18n/dich_may_chu", () => ({ getTranslations: async () => t }));
vi.mock("@neon/auth/next/server", () => ({ createNeonAuth: () => null }));
vi.mock("@/lib/auth/phien", () => ({ layPhien: async () => ({ rest, token: "t", uid: UID }), layToken: async () => "t", idNguoiDung: () => UID, emailTrongToken: () => "a@b.vn" }));
vi.mock("@/lib/db/admin", () => ({ sqlDichVu: () => async (q: unknown, p?: unknown) => { ghi("sql", p ?? []); return [{ kq: { ok: true, data: van(), errors: [] } }]; } }));
vi.mock("@/lib/auth/guard", () => ({ requirePortal: async (_l: string, _r: string, org?: string) => { if (org !== undefined && org !== "truong-a") throw new Error("CHUYEN cong"); return { id: UID, email: "a@b.vn", isPlatformAdmin: true, memberships: van() }; } }));
vi.mock("@/lib/auth/session", () => ({ currentUser: async () => ({ id: UID, email: "a@b.vn", isPlatformAdmin: true, memberships: [], portal: null }) }));

const tep = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? tep(join(d, e.name)) : e.name === "page.tsx" ? [join(d, e.name)] : []));
const CHUNG: Record<string, string> = { locale: "vi", org: "truong-a", ngay: "2030-01-05", mau: "1", p: "{}", q: "an" };

describe("AV1: tham số của trang được kiểm trước khi tới truy vấn (ASVS 2.2.1)", () => {
  it("mọi trang nhận tham số chạy được với giá trị đúng dạng và không chuyển giá trị sai dạng xuống CSDL", async () => {
    vi.stubGlobal("fetch", async (u: unknown, i?: RequestInit) => { ghi("fetch", String(u), i?.body); return new Response("{}"); });
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.stubEnv("NEON_DATA_API_URL", "https://x.test/neondb/rest/v1");
    // Ngày giờ giả có thể không đọc được; việc in ngày không phải điều đang kiểm.
    vi.stubGlobal("Intl", { ...Intl, NumberFormat: Intl.NumberFormat, Collator: Intl.Collator, DateTimeFormat: class { format() { return ""; } formatToParts() { return []; } resolvedOptions() { return {}; } } });
    const hong: string[] = [];
    const xuyen: string[] = [];
    let soTrang = 0;
    for (const p of tep("src/app").sort()) {
      const src = readFileSync(p, "utf8");
      const ten = [...p.matchAll(/\[([A-Za-z]+)\]/g)].map((m) => m[1]).filter((k) => k !== "locale");
      const truy = /searchParams/.test(src)
        ? [...new Set([...src.matchAll(/\bsp\.([A-Za-z_]+)|\bsp\["([A-Za-z_]+)"\]|mot\("([A-Za-z_]+)"\)|tho\.([A-Za-z_]+)/g)].map((m) => m[1] ?? m[2] ?? m[3] ?? m[4]))]
        : [];
      if (!ten.length && !truy.length) continue;
      soTrang++;
      const mod = (await import(/* @vite-ignore */ `../${p}`)) as { default: (x: unknown) => Promise<unknown> };
      const goi = async (xau: string | null) => {
        const gt = (k: string) => (k === xau ? XAU : CHUNG[k] ?? UID);
        gui.length = 0;
        try {
          await mod.default({
            params: Promise.resolve(Object.fromEntries(["locale", ...ten].map((k) => [k, gt(k)]))),
            searchParams: Promise.resolve(Object.fromEntries(truy.map((k) => [k, gt(k)]))),
          });
        } catch (e) {
          const m = String((e as Error).message);
          if (!m.startsWith("CHUYEN") && m !== "KHONG_CO") return m.slice(0, 90);
        }
        return "";
      };
      const loi = await goi(null);
      if (loi) hong.push(`${p}: ${loi}`);
      for (const k of [...ten, ...truy]) {
        await goi(k);
        if (gui.some((g) => g.includes(DAU))) xuyen.push(`${p}: ${k}`);
      }
    }
    expect(soTrang).toBeGreaterThan(60);
    expect(hong).toEqual([]);
    expect(xuyen).toEqual([]);
  }, 120_000);
});
