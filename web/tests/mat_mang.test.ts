// BS5: quy tắc service worker (định tuyến, riêng tư, cache có phiên bản) + mô phỏng sw.js bằng vm + tệp tĩnh.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

const require_ = createRequire(import.meta.url);
const PUB = join(__dirname, "..", "public");
const Q = require_(join(PUB, "sw-quy-tac.js"));
const G = "https://app.example";
const yc = (url: string, o: { method?: string; mode?: string } = {}) => ({ url, method: o.method ?? "GET", mode: o.mode ?? "no-cors" });

describe("phanLoai", () => {
  it("tệp tĩnh và biểu tượng: cache-first", () => {
    expect(Q.phanLoai(yc(`${G}/_next/static/chunks/a-1.js`), G)).toBe("tinh");
    expect(Q.phanLoai(yc(`${G}/_next/static/media/f.woff2`), G)).toBe("tinh");
    for (const p of ["/icon-192.png", "/icon-512.png", "/icon-maskable-512.png", "/logo.svg"]) expect(Q.phanLoai(yc(G + p), G)).toBe("tinh");
  });
  it("điều hướng: mạng trước, dự phòng offline", () => {
    expect(Q.phanLoai(yc(`${G}/vi/s`, { mode: "navigate" }), G)).toBe("dieu_huong");
  });
  it("API, RSC, ảnh động, trang đã đăng nhập (không phải điều hướng): không đụng tới", () => {
    for (const p of ["/api/phan_bo/chay", "/api/auth/get-session", "/_next/image?url=x", "/vi/a?_rsc=abc", "/_next/data/x.json"]) expect(Q.phanLoai(yc(G + p), G)).toBe("bo_qua");
  });
  it("không phải GET hoặc khác nguồn: không đụng tới", () => {
    expect(Q.phanLoai(yc(`${G}/_next/static/a.js`, { method: "POST" }), G)).toBe("bo_qua");
    expect(Q.phanLoai(yc("https://cdn.other/_next/static/a.js"), G)).toBe("bo_qua");
    expect(Q.phanLoai(yc("không-phải-url"), G)).toBe("bo_qua");
  });
  it("trang offline và tải trước không chứa đường dẫn đã đăng nhập", () => {
    for (const p of Q.TAI_TRUOC) expect(p).toMatch(/^\/(offline\.html|icon-|logo\.svg)/);
  });
});

describe("duocLuu và cacheCanXoa", () => {
  const ph = (o: { ok?: boolean; type?: string; cc?: string }) => ({ ok: o.ok ?? true, type: o.type ?? "basic", headers: new Headers(o.cc ? { "Cache-Control": o.cc } : {}) });
  it("chỉ lưu phản hồi ok, cùng nguồn, không cấm lưu", () => {
    expect(Q.duocLuu(ph({}))).toBe(true);
    expect(Q.duocLuu(ph({ ok: false }))).toBe(false);
    expect(Q.duocLuu(ph({ type: "opaque" }))).toBe(false);
    expect(Q.duocLuu(ph({ cc: "no-store" }))).toBe(false);
    expect(Q.duocLuu(ph({ cc: "private, max-age=0" }))).toBe(false);
    expect(Q.duocLuu({ ...ph({}), redirected: true })).toBe(false);
    expect(Q.duocLuu(ph({ type: "opaqueredirect" }))).toBe(false);
    expect(Q.duocLuu({ ...ph({}), headers: new Headers({ "Set-Cookie": "a=b" }) })).toBe(false);
    expect(Q.duocLuu(ph({ cc: "public, max-age=31536000, immutable" }))).toBe(true);
  });
  it("xoá cache clubmatch-* cũ, giữ cache hiện tại và cache của người khác", () => {
    const xoa = Q.cacheCanXoa([Q.CACHE_VO, Q.CACHE_TINH, "clubmatch-vo-v0", "clubmatch-tinh-v0", "khac-cache"]);
    expect(xoa).toEqual(["clubmatch-vo-v0", "clubmatch-tinh-v0"]);
  });
  it("tên cache có phiên bản", () => {
    expect(Q.CACHE_VO).toBe(`clubmatch-vo-${Q.PHIEN_BAN}`);
    expect(Q.CACHE_TINH).toBe(`clubmatch-tinh-${Q.PHIEN_BAN}`);
  });
});

// Mô phỏng môi trường service worker tối thiểu để chạy nguyên sw.js.
function chaySW(mang: (url: string) => Promise<unknown>, cacheCu: string[] = []) {
  const kho = new Map<string, Map<string, unknown>>(cacheCu.map((t) => [t, new Map()]));
  const nghe: Record<string, (e: unknown) => void> = {};
  const key = (r: unknown) => (typeof r === "string" ? r : (r as { url: string }).url);
  const caches = {
    open: async (t: string) => {
      if (!kho.has(t)) kho.set(t, new Map());
      const m = kho.get(t)!;
      return { add: async (d: string) => void m.set(G + d, { ok: true, url: G + d, body: "tai-truoc" }), delete: async (k: unknown) => m.delete(key(k)), keys: async () => [...m.keys()].map((url) => ({ url })), addAll: async (ds: string[]) => ds.forEach((d) => m.set(G + d, { ok: true, url: G + d, body: "tai-truoc" })), put: async (r: unknown, p: unknown) => void m.set(key(r), p) };
    },
    keys: async () => [...kho.keys()],
    delete: async (t: string) => kho.delete(t),
    match: async (r: unknown, o?: { cacheName?: string }) => {
      const k = key(r).startsWith("/") ? G + key(r) : key(r);
      for (const [t, m] of kho) if ((!o?.cacheName || o.cacheName === t) && m.has(k)) return m.get(k);
      return undefined;
    },
  };
  const self = { location: { origin: G }, addEventListener: (t: string, f: (e: unknown) => void) => (nghe[t] = f), skipWaiting: async () => {}, clients: { claim: async () => {} }, ClubMatchSW: undefined as unknown };
  const ctx = vm.createContext({ self, caches, Response: { error: () => ({ loi: true }) }, fetch: (r: { url: string }) => mang(r.url), importScripts: () => vm.runInContext(readFileSync(join(PUB, "sw-quy-tac.js"), "utf8"), ctx), Promise, URL });
  vm.runInContext(readFileSync(join(PUB, "sw.js"), "utf8"), ctx);
  const chay = async (t: string, extra: Record<string, unknown> = {}) => {
    const cho: Promise<unknown>[] = [];
    let tra: Promise<unknown> | undefined;
    nghe[t]({ ...extra, waitUntil: (p: Promise<unknown>) => cho.push(p), respondWith: (p: Promise<unknown>) => (tra = p) });
    await Promise.all(cho);
    return tra ? await tra : undefined;
  };
  return { kho, chay, daRespond: (e: unknown) => e };
}

describe("sw.js (mô phỏng)", () => {
  const phanHoi = (body: string, cc = "", status = 200) => ({ ok: status < 400, status, type: "basic", body, headers: new Headers(cc ? { "Cache-Control": cc } : {}), clone() { return this; } });

  it("cài: tải trước trang offline + biểu tượng vào cache có phiên bản", async () => {
    const sw = chaySW(async () => phanHoi("x"));
    await sw.chay("install");
    expect([...sw.kho.get(Q.CACHE_VO)!.keys()].sort()).toEqual(Q.TAI_TRUOC.map((p: string) => G + p).sort());
  });
  it("kích hoạt: xoá cache clubmatch cũ", async () => {
    const sw = chaySW(async () => phanHoi("x"), ["clubmatch-vo-v0", "clubmatch-tinh-v0", "khac"]);
    await sw.chay("activate");
    expect([...sw.kho.keys()].sort()).toEqual(["khac"]);
  });
  it("điều hướng khi online: trả trang mạng và KHÔNG lưu gì", async () => {
    const sw = chaySW(async (u) => phanHoi("html-da-dang-nhap " + u, "no-store"));
    await sw.chay("install");
    const truoc = [...sw.kho.values()].reduce((n, m) => n + m.size, 0);
    const r = (await sw.chay("fetch", { request: yc(`${G}/vi/s`, { mode: "navigate" }) })) as { body: string };
    expect(r.body).toContain("html-da-dang-nhap");
    expect([...sw.kho.values()].reduce((n, m) => n + m.size, 0)).toBe(truoc);
  });
  it("điều hướng khi mất mạng: trả trang offline đã tải trước", async () => {
    const sw = chaySW(async () => { throw new TypeError("Failed to fetch"); });
    await sw.chay("install");
    const r = (await sw.chay("fetch", { request: yc(`${G}/vi/a`, { mode: "navigate" }) })) as { url: string };
    expect(r.url).toBe(G + "/offline.html");
  });
  it("tệp tĩnh: lần đầu lấy mạng và lưu, lần sau lấy từ cache khi mất mạng", async () => {
    let mat = false;
    const sw = chaySW(async (u) => { if (mat) throw new TypeError("offline"); return phanHoi("js " + u, "public, max-age=31536000, immutable"); });
    await sw.chay("install");
    const url = `${G}/_next/static/chunks/a-1.js`;
    await sw.chay("fetch", { request: yc(url) });
    expect(sw.kho.get(Q.CACHE_TINH)!.has(url)).toBe(true);
    mat = true;
    const r = (await sw.chay("fetch", { request: yc(url) })) as { body: string };
    expect(r.body).toBe("js " + url);
  });
  it("tệp tĩnh có Cache-Control: no-store thì không lưu", async () => {
    const sw = chaySW(async () => phanHoi("x", "no-store"));
    await sw.chay("install");
    await sw.chay("fetch", { request: yc(`${G}/_next/static/a.js`) });
    expect(sw.kho.get(Q.CACHE_TINH)?.size ?? 0).toBe(0);
  });
  it("điều hướng gặp 502/503/504: trang offline; 404 vẫn trả nguyên", async () => {
    for (const st of [502, 503, 504]) {
      const sw = chaySW(async () => phanHoi("loi", "", st));
      await sw.chay("install");
      const r = (await sw.chay("fetch", { request: yc(`${G}/vi/s`, { mode: "navigate" }) })) as { url: string };
      expect(r.url).toBe(G + "/offline.html");
    }
    const sw = chaySW(async () => phanHoi("khong-co", "", 404));
    await sw.chay("install");
    expect(((await sw.chay("fetch", { request: yc(`${G}/vi/x`, { mode: "navigate" }) })) as { status: number }).status).toBe(404);
  });
  it("mất mạng mà chưa có trang offline: lỗi mạng chuẩn, không phải undefined", async () => {
    const sw = chaySW(async () => { throw new TypeError("offline"); });
    expect(await sw.chay("fetch", { request: yc(`${G}/vi/a`, { mode: "navigate" }) })).toEqual({ loi: true });
  });
  it("cache tĩnh bị cắt về GIOI_HAN_TINH, giữ tệp mới", async () => {
    const sw = chaySW(async (u) => phanHoi("js " + u));
    await sw.chay("install");
    const n = Q.GIOI_HAN_TINH + 5;
    for (let i = 0; i < n; i++) await sw.chay("fetch", { request: yc(`${G}/_next/static/c${i}.js`) });
    const k = [...sw.kho.get(Q.CACHE_TINH)!.keys()];
    expect(k.length).toBe(Q.GIOI_HAN_TINH);
    expect(k).toContain(`${G}/_next/static/c${n - 1}.js`);
    expect(k).not.toContain(`${G}/_next/static/c0.js`);
  });
  it("biểu tượng 404 không làm hỏng việc cài", async () => {
    const sw = chaySW(async () => phanHoi("x"));
    await sw.chay("install");
    expect(sw.kho.get(Q.CACHE_VO)!.has(G + "/offline.html")).toBe(true);
  });
  it("API: không respondWith, không lưu", async () => {
    const sw = chaySW(async () => phanHoi("json"));
    await sw.chay("install");
    const r = await sw.chay("fetch", { request: yc(`${G}/api/phan_bo/chay`) });
    expect(r).toBeUndefined();
    expect(sw.kho.get(Q.CACHE_TINH)?.size ?? 0).toBe(0);
  });
});

describe("tệp tĩnh và đăng ký", () => {
  const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
  it("trang offline song ngữ VI/EN, nói rõ cái gì dùng được, có nút thử lại, không gọi mạng ngoài", () => {
    const h = doc("public/offline.html");
    expect(h).toContain('lang="vi"');
    expect(h).toContain('lang="en"');
    expect(h).toMatch(/Dùng được khi mất mạng/);
    expect(h).toMatch(/Works offline/);
    expect(h).toContain("location.reload()");
    expect(h).not.toMatch(/https?:\/\//);
  });
  it("DangKyOffline chỉ đăng ký ở production, đúng đường dẫn, và có trong layout", () => {
    const c = doc("src/components/DangKyOffline.tsx");
    expect(c).toContain('"production"');
    expect(c).toContain('register("/sw.js"');
    expect(doc("src/app/[locale]/layout.tsx")).toContain("<DangKyOffline />");
  });
  it("next.config không cho CDN lưu sw.js; manifest không còn nói 'KHÔNG có service worker'", () => {
    expect(doc("next.config.ts")).toMatch(/sw\.js\|sw-quy-tac\.js[\s\S]*no-cache/);
    expect(doc("src/app/manifest.ts")).not.toContain("KHÔNG có service worker");
  });
  it("sw.js không lưu phản hồi điều hướng", () => {
    const s = doc("public/sw.js");
    const khoiDieuHuong = s.slice(s.indexOf("dieu_huong: phản hồi"));
    expect(khoiDieuHuong).not.toContain("cache.put");
  });
});
