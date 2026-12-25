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
// NN3: «animation ổn nhưng load chậm quá»: chữ mới không đợi máy chủ nữa.
// Khung hình thật đo bằng Chromium trong scripts/do-muot-ngon-ngu.mjs; ở đây giữ các luật không cần vẽ.
const css = readFileSync(join(__dirname, "../src/app/globals.css"), "utf8");

const dh = vi.hoisted(() => ({ duong: "/hoi-dap" }));
const bo: { refresh: () => void; push?: (d: string) => void } = { refresh: () => {} };
vi.mock("next/navigation", async (goc) => ({ ...(await goc<object>()), usePathname: () => dh.duong, useRouter: () => bo }));

type Chay = { tuy: KeyframeAnimationOptions; el: Element; khung: Keyframe[] | PropertyIndexedKeyframes; lang: string; cancel: ReturnType<typeof vi.fn> };
let chay: Chay[], giam: boolean;
let hop: HTMLElement, root: Root;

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
  [chay, giam] = [[], false];
  delete document.documentElement.dataset.xem;
  Object.assign(dh, { duong: "/hoi-dap" });
  window.history.replaceState(null, "", "/hoi-dap");
  vi.stubGlobal("matchMedia", () => ({ matches: giam }));
  Element.prototype.animate = function (khung: never, tuy: never) { const c: Chay = { tuy, el: this, khung, lang: hop.querySelector("#doan")?.textContent ?? "", cancel: vi.fn() }; chay.push(c); return c as unknown as Animation; };
  hop = document.body.appendChild(Object.assign(document.createElement("main"), { id: "main" }));
  hop.getBoundingClientRect = () => ({ top: 0, bottom: 100, left: 0, width: 100, height: 100 }) as DOMRect;
  root = createRoot(hop);
});
afterEach(() => { act(() => root.unmount()); hop.remove(); vi.useRealTimers(); vi.unstubAllGlobals(); });

/** Người dùng bấm EN: địa chỉ đổi, chữ có sẵn hiện ra, router đi lấy phần của máy chủ. */
const bamEn = async () => {
  const { doiNgonNgu } = await import("@/lib/ngon_ngu/doi");
  dh.duong = "/en/faq";
  await act(async () => doiNgonNgu("en"));
  await dat("vi");
};
const xem = () => document.documentElement.dataset.xem;
const [chuVi, chuEn] = [viMsg.nav.signIn, enMsg.nav.signIn];

describe("NN3: chữ mới hiện ngay từ chữ có sẵn, không đợi máy chủ", () => {
  it("bấm là chữ cũ tan (90 ms) rồi chữ mới hiện, dù máy chủ chưa trả lời", async () => {
    await dat("vi");
    await bamEn();
    expect(chay.length).toBeGreaterThan(0);
    expect(xem()).toBeUndefined();
    await cho(95);
    expect(xem()).toBe("en");
    expect(doan()).toBe(chuVi); // chữ thật của trang vẫn là bản cũ: giu_cho.css hiện bản có sẵn
    expect(chay.slice(0, chay.length / 2).every((c) => c.cancel.mock.calls.length > 0)).toBe(true); // không để lại chữ mờ
  });
  it("dữ liệu về giữa lúc chữ đang hiện: đợi hiện xong mới thay, và không chạy hiệu ứng lần nữa", async () => {
    await dat("vi");
    await bamEn();
    await cho(95);
    const n = chay.length;
    await dat("en", true);
    expect(doan()).toBe(chuVi);
    await cho(250);
    expect(doan()).toBe(chuEn);
    expect(xem()).toBe("en");
    expect(chay).toHaveLength(n);
  });
  it("bấm EN rồi bấm VI ngay: chữ dừng ở VI, dù bản EN về sau", async () => {
    const { doiNgonNgu } = await import("@/lib/ngon_ngu/doi");
    await dat("vi");
    await bamEn();
    await cho(40);
    await act(async () => { dh.duong = "/hoi-dap"; doiNgonNgu("vi"); });
    await dat("en", true);
    await cho(400);
    expect(xem()).toBe("vi");
    expect(doan()).toBe(chuEn); // lượt lấy VI tiếp theo sẽ thay; mắt đã thấy VI
  });
  it("địa chỉ đổi ngôn ngữ bằng đường khác (Quay lại): chữ theo ngay", async () => {
    await dat("vi");
    dh.duong = "/en/faq";
    await dat("vi");
    await cho(95);
    expect(xem()).toBe("en");
  });
  it("giu_cho.css: bật ngôn ngữ nào thì ẩn chữ thật của ô và hiện chữ có sẵn của đúng ngôn ngữ đó", () => {
    const g = readFileSync(join(__dirname, "../src/app/giu_cho.css"), "utf8");
    for (const l of ["vi", "en"]) expect(g).toContain(`html[data-xem="${l}"] chu-n:is([data-${l}], [data-b="${l}"])`);
  });
  it("trong lúc đợi: liên kết cũ dẫn tới bản của ngôn ngữ mới, biểu mẫu gửi đúng ngôn ngữ mới", async () => {
    const di = vi.fn();
    Object.assign(bo, { push: di });
    await dat("vi");
    document.body.insertAdjacentHTML("beforeend", '<div id="thu"><a id="lk" href="/dieu-khoan?x=1#a">x</a><a id="api" href="/api/x">x</a><form id="bm"><input type="hidden" name="locale" value="vi"></form></div>');
    const nhan = (id: string) => { const e = new MouseEvent("click", { bubbles: true, cancelable: true }); document.getElementById(id)!.addEventListener("click", (x) => x.preventDefault()); document.getElementById(id)!.dispatchEvent(e); };
    nhan("lk");
    expect(di).not.toHaveBeenCalled(); // chưa đổi ngôn ngữ: không đụng gì
    await bamEn();
    nhan("lk"); nhan("api");
    expect(di.mock.calls).toEqual([["/en/terms?x=1#a"]]);
    document.getElementById("bm")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    expect(document.querySelector<HTMLInputElement>("#bm input")!.value).toBe("en");
    document.getElementById("thu")!.remove();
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
  it("giảm chuyển động: chữ thay ngay, không hiệu ứng nào chạy", async () => {
    giam = true;
    await dat("vi");
    await bamEn();
    expect(xem()).toBe("en");
    await dat("en", true);
    expect(doan()).toBe(chuEn);
    expect(chay).toHaveLength(0);
  });
  it("chỉ mờ và đậm chữ, dưới 300 ms (DESIGN.md L17); không gì trượt", async () => {
    const m = await import("@/lib/ngon_ngu/muot");
    for (const ms of [m.TAN, m.HIEN]) expect(ms).toBeLessThan(300);
    const s = readFileSync(join(__dirname, "../src/lib/ngon_ngu/muot.ts"), "utf8");
    const goi = [...s.matchAll(/\.animate\(([^;]*)/g)].map((x) => x[1]).join("\n");
    expect(goi).not.toMatch(/\b(translate|height|width|top|left|margin|padding|fontSize|transform)\b/);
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
