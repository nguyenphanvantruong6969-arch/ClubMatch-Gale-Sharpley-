// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement, startTransition } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider, useTranslations } from "next-intl";
import enMsg from "../messages/en.json";
import viMsg from "../messages/vi.json";

// NN2 (Truong, 2026-12-25): «hãy làm cho animation chuyển qua chuyển lại tiếng Anh và Việt mượt mà hơn».
// Khung hình thật đo bằng Chromium trong scripts/do-muot-ngon-ngu.mjs; ở đây giữ các luật không cần vẽ.
const css = readFileSync(join(__dirname, "../src/app/globals.css"), "utf8");

const dh = vi.hoisted(() => ({ duong: "/hoi-dap" }));
const bo = { refresh: () => {} };
vi.mock("next/navigation", async (goc) => ({ ...(await goc<object>()), usePathname: () => dh.duong, useRouter: () => bo }));

type Chay = { tuy: KeyframeAnimationOptions; el: Element; khung: Keyframe[] | PropertyIndexedKeyframes; lang: string; cancel: ReturnType<typeof vi.fn> };
let chay: Chay[], giam: boolean, bao: ((e: { name: string; startTime: number }[]) => void)[];
let hop: HTMLElement, root: Root;
const thuocTinh = (c: Chay) => Object.keys(Array.isArray(c.khung) ? c.khung[0] : c.khung)[0];

function Trang() {
  const t = useTranslations("nav");
  return createElement("div", null, createElement("p", { id: "doan" }, t("signIn")), createElement("button", { type: "button", id: "nut" }, t("signIn")), createElement("p", null, "12 / 30"));
}
const dat = async (l: "vi" | "en", chuyen = false) => {
  const { default: GiuNgonNgu } = await import("@/components/GiuNgonNgu");
  const cay = createElement(NextIntlClientProvider, { locale: l, messages: (l === "en" ? enMsg : viMsg) as never, timeZone: "UTC" } as never, createElement(GiuNgonNgu), createElement(Trang));
  await act(async () => { if (chuyen) startTransition(() => root.render(cay)); else root.render(cay); });
};
const cho = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const doan = () => hop.querySelector("#doan")!.textContent;

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  [chay, giam, bao] = [[], false, []];
  Object.assign(dh, { duong: "/hoi-dap" });
  window.history.replaceState(null, "", "/hoi-dap");
  vi.stubGlobal("matchMedia", () => ({ matches: giam }));
  vi.stubGlobal("PerformanceObserver", class { constructor(f: (l: { getEntries: () => unknown[] }) => void) { bao.push((e) => f({ getEntries: () => e })); } observe() {} disconnect() {} });
  Element.prototype.animate = function (khung: never, tuy: never) { const c: Chay = { tuy, el: this, khung, lang: hop.querySelector("#doan")?.textContent ?? "", cancel: vi.fn() }; chay.push(c); return c as unknown as Animation; };
  hop = document.body.appendChild(Object.assign(document.createElement("main"), { id: "main" }));
  hop.getBoundingClientRect = () => ({ top: 0, bottom: 100, left: 0, width: 100, height: 100 }) as DOMRect;
  root = createRoot(hop);
});
afterEach(() => { act(() => root.unmount()); hop.remove(); vi.useRealTimers(); vi.unstubAllGlobals(); });

/** Người dùng đã bấm EN: địa chỉ đổi, router đi lấy chữ. */
const bamEn = async () => { window.history.replaceState(null, "", "/en/faq"); dh.duong = "/en/faq"; await dat("vi"); };
const tai = (name: string) => act(async () => { const e = [{ name, startTime: performance.now() }]; bao.forEach((f) => f(e)); });
const [chuVi, chuEn] = [viMsg.nav.signIn, enMsg.nav.signIn];

describe("chữ cũ tan rồi chữ mới mới hiện", () => {
  it("khung trang về trước nội dung: chữ cũ đứng nguyên, chưa mờ; về đủ mới tan, tan xong mới thay", async () => {
    await dat("vi");
    await bamEn();
    await dat("en", true);
    await cho(300);
    expect(doan()).toBe(chuVi);
    expect(chay).toHaveLength(0);
    await tai("http://localhost:3000/en/how-it-works?_rsc=1"); // tải sẵn một trang khác: không tính
    expect(chay).toHaveLength(0);
    await tai("http://localhost:3000/en/faq?_rsc=1");
    expect(chay.length).toBeGreaterThan(0);
    expect(chay.every((c) => c.lang === chuVi)).toBe(true);
    expect(doan()).toBe(chuVi);
    await cho(120);
    expect(doan()).toBe(chuEn);
    const moi = chay.filter((c) => c.lang === chuEn);
    expect(moi.length).toBeGreaterThan(0);
    expect(chay.filter((c) => c.lang === chuVi).every((c) => c.cancel.mock.calls.length > 0)).toBe(true); // không để lại chữ mờ
  });
  it("chỉ chữ mờ, nền nút đứng yên; số không có chữ thì không nhấp nháy", async () => {
    const { chuDangThay } = await import("@/lib/ngon_ngu/muot");
    await dat("vi");
    for (const e of hop.querySelectorAll("*")) e.getBoundingClientRect = hop.getBoundingClientRect;
    const c = chuDangThay();
    expect(c.find((x) => x.el.id === "nut")?.nen).toBe(true);
    expect(c.find((x) => x.el.id === "doan")?.nen).toBe(false);
    expect(c.some((x) => x.el.textContent === "12 / 30")).toBe(false);
  });
  it("trình duyệt không báo đã tải xong: vẫn thay chữ sau 1,5 giây, không kẹt", async () => {
    await dat("vi");
    await bamEn();
    await dat("en", true);
    await cho(1600);
    expect(doan()).toBe(chuEn);
  });
  it("giảm chuyển động: chữ vẫn tan và hiện tại chỗ, nhưng không gì dịch chuyển, không sóng, mỗi nửa không quá 150 ms", async () => {
    giam = true;
    await dat("vi");
    await bamEn();
    await dat("en", true);
    await tai("http://localhost:3000/en/faq?_rsc=1");
    await cho(120);
    expect(doan()).toBe(chuEn);
    expect(chay.length).toBeGreaterThan(0);
    for (const c of chay) {
      expect(["opacity", "color"]).toContain(thuocTinh(c));
      expect(c.tuy.duration).toBeLessThanOrEqual(150);
      expect(c.tuy.delay ?? 0).toBe(0);
    }
  });
});

describe("khối bị xê dịch thì trượt", () => {
  it("cả cụm trượt cùng nhau, chỉ theo chiều dọc; khối chứa phần tử cố định thì không dịch", async () => {
    const { layChoDung, hienChu } = await import("@/lib/ngon_ngu/muot");
    hop.innerHTML = `<section id="a"><p id="a1">Một</p></section><section id="b"><p id="b1">Hai</p><div id="thanh" style="position: fixed">Ba</div></section>`;
    const y: Record<string, number> = { a: 10, a1: 10, b: 60, b1: 60, thanh: 90 };
    for (const id of Object.keys(y)) hop.querySelector(`#${id}`)!.getBoundingClientRect = () => ({ top: y[id], bottom: y[id] + 20, left: y[id], width: 50, height: 20 }) as DOMRect;
    const cu = layChoDung();
    for (const id of ["a", "a1", "b", "b1"]) y[id] += 30;
    hienChu(cu);
    const truot = chay.filter((c) => thuocTinh(c) === "translate" && !(c.khung as { translate: string[] }).translate[0].endsWith(" 8px")).map((c) => [c.el.id, (c.khung as { translate: string[] }).translate[0]]);
    expect(truot).toEqual([["a", "0px -30px"], ["b1", "0px -30px"]]);
  });
  it("chữ mới hiện thành làn sóng từ nút VI / EN: càng xa nút càng trễ, trễ nhất SONG ms", async () => {
    const { hienChu, SONG } = await import("@/lib/ngon_ngu/muot");
    hop.innerHTML = `<div class="lang-switch"></div><p id="gan">Gần</p><p id="xa">Xa</p>`;
    const o = (top: number, left: number) => () => ({ top, bottom: top + 10, left, right: left + 10, width: 10, height: 10 }) as DOMRect;
    hop.querySelector(".lang-switch")!.getBoundingClientRect = o(0, window.innerWidth - 10);
    hop.querySelector("#gan")!.getBoundingClientRect = o(30, window.innerWidth - 60);
    hop.querySelector("#xa")!.getBoundingClientRect = o(window.innerHeight - 10, 0);
    hienChu(new Map());
    const tre = (id: string) => chay.find((c) => c.el.id === id && thuocTinh(c) === "opacity")!.tuy.delay!;
    expect(tre("gan")).toBeLessThan(20);
    expect(tre("xa")).toBeGreaterThan(SONG * 0.9);
    expect(tre("xa")).toBeLessThanOrEqual(SONG);
  });
  it("chỉ dùng opacity, translate và color; mọi hiệu ứng dưới 300 ms (DESIGN.md L17)", async () => {
    const m = await import("@/lib/ngon_ngu/muot");
    for (const ms of [m.TAN, m.HIEN, m.TRUOT]) expect(ms).toBeLessThan(300);
    const s = readFileSync(join(__dirname, "../src/lib/ngon_ngu/muot.ts"), "utf8");
    const goi = [...s.matchAll(/\.animate\(([^;]*)/g)].map((x) => x[1]).join("\n");
    expect(goi).not.toMatch(/\b(height|width|top|left|margin|padding|fontSize|transform)\b/);
  });
});

describe("nút VI / EN và phông chữ", () => {
  it("một vệt chọn trượt bằng translate, chỉ khi cho phép chuyển động; hai ô bằng nhau", () => {
    expect(css).toMatch(/\.lang-switch \{[^}]*grid-template-columns: 1fr 1fr/);
    expect(css).toMatch(/prefers-reduced-motion: no-preference\) \{\s*\.lang-switch::before \{ transition: translate \d+ms/);
  });
  it("tải sẵn bộ chữ La-tinh và Việt của phông chính; bỏ qua bộ khác và người tiết kiệm dữ liệu", async () => {
    const { taiPhong } = await import("@/lib/ngon_ngu/muot");
    const f = (family: string, unicodeRange: string, status = "unloaded") => ({ family, unicodeRange, status, load: vi.fn(async () => {}) });
    const ds = [f("BVP", "U+0102-0103, U+1EA0-1EF9"), f("BVP", "U+0000-00FF"), f("BVP", "U+0100-02BA"), f("Khac", "U+1EA0-1EF9"), f("BVP", "U+1EA0-1EF9", "loaded")];
    Object.defineProperty(document, "fonts", { value: ds, configurable: true });
    document.body.style.fontFamily = `"BVP", sans-serif`;
    taiPhong();
    expect(ds.map((x) => x.load.mock.calls.length)).toEqual([1, 1, 0, 0, 0]);
    Object.defineProperty(navigator, "connection", { value: { saveData: true }, configurable: true });
    taiPhong();
    expect(ds[0].load).toHaveBeenCalledTimes(1);
    Reflect.deleteProperty(navigator, "connection");
    Reflect.deleteProperty(document, "fonts");
  });
});
