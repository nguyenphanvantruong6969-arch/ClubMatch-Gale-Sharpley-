// @vitest-environment jsdom
/** SP2 lô D: mã cá nhân đọc được lúc gõ, che khi đã đủ và rời ô. */
import { readFileSync } from "node:fs";
import { NextIntlClientProvider } from "next-intl";
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import tin from "../messages/vi.json";
import { DO_DAI, BANG_CHU, kyTuKiemTra, SO_KY_TU_NGAU_NHIEN } from "../src/lib/ma_ca_nhan/ma_chung";
import { cauHinhPostHog } from "../src/lib/phan_tich/cau_hinh";

const mocks = vi.hoisted(() => ({ vaoBangMa: vi.fn() }));
vi.mock("@/app/[locale]/vao/actions", () => ({ vaoBangMa: mocks.vaoBangMa }));

import VaoForm from "../src/components/vao/VaoForm";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const than = BANG_CHU.slice(2, 2 + SO_KY_TU_NGAU_NHIEN);
const MA = than + kyTuKiemTra(than);
const NHOM = MA.match(/.{4}/g)!.join("-");

let goc: ReturnType<typeof createRoot> | null = null;
let hoTro = true;
beforeEach(() => {
  hoTro = true;
  vi.stubGlobal("CSS", { supports: () => hoTro });
  window.history.replaceState(null, "", "/vi/vao");
});
afterEach(() => { act(() => goc?.unmount()); document.body.innerHTML = ""; vi.unstubAllGlobals(); mocks.vaoBangMa.mockReset(); });

function dung() {
  const d = document.body.appendChild(document.createElement("div"));
  goc = createRoot(d);
  act(() => goc!.render(h(NextIntlClientProvider, {
    locale: "vi", timeZone: "Asia/Ho_Chi_Minh", messages: tin as never,
    children: h(VaoForm, { locale: "vi", siteKey: null }),
  })));
  const o = d.querySelector<HTMLInputElement>('[name="ma"]')!;
  const che = () => o.classList.contains("vao-che");
  const nut = () => d.querySelector<HTMLButtonElement>(".vao-nhan button")!;
  const go = (v: string) => {
    const dat = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    act(() => { dat.call(o, v); o.dispatchEvent(new Event("input", { bubbles: true })); });
  };
  const vao = () => act(() => { o.focus(); });
  const roi = () => act(() => { o.blur(); });
  return { d, o, che, nut, go, vao, roi };
}
const bam = (b: HTMLElement) => act(() => { b.click(); });

describe("SP2 lô D: che mã cá nhân", () => {
  it("D1: ô mã không bao giờ là ô mật khẩu", () => {
    const x = dung();
    expect(x.o.type).toBe("text");
    x.vao(); x.go(MA); x.roi();
    expect(x.o.type).toBe("text");
    bam(x.nut());
    expect(x.o.type).toBe("text");
    expect(readFileSync("src/components/vao/VaoForm.tsx", "utf8")).not.toContain("password");
  });

  it("D2: chỉ che khi mã đủ, đúng và đã rời ô; vào lại ô không tự hiện", () => {
    expect(MA).toHaveLength(DO_DAI);
    const x = dung();
    x.vao(); x.go(MA.slice(0, 8)); x.roi();
    expect(x.che()).toBe(false);
    x.vao(); x.go(MA);
    expect(x.che()).toBe(false); // đang gõ
    x.roi();
    expect(x.che()).toBe(true);
    x.vao();
    expect(x.che()).toBe(true);
    x.go(MA.slice(0, -1)); // sửa thành thiếu: hiện lại để sửa
    expect(x.che()).toBe(false);
  });

  it("D2: trình duyệt không che được thì ô luôn đọc được và không có nút", () => {
    hoTro = false;
    const x = dung();
    x.vao(); x.go(MA); x.roi();
    expect(x.che()).toBe(false);
    expect(x.nut()).toBeNull();
  });

  it("D3: nút đổi chữ và đổi trạng thái, không cướp con trỏ, không aria-pressed", () => {
    const x = dung();
    expect(x.nut().className).toContain("vao-an-cho");
    x.vao(); x.go(MA); x.roi();
    expect(x.nut().type).toBe("button");
    expect(x.nut().textContent).toBe(tin.vao.hienMa);
    expect(x.nut().hasAttribute("aria-pressed")).toBe(false);
    bam(x.nut());
    expect(x.che()).toBe(false);
    expect(x.nut().textContent).toBe(tin.vao.anMa);
    bam(x.nut());
    expect(x.che()).toBe(true);
    const nhan = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    act(() => { x.nut().dispatchEvent(nhan); });
    expect(nhan.defaultPrevented).toBe(true);
  });

  it("mã từ liên kết QR che ngay", () => {
    window.history.replaceState(null, "", `/vi/vao#ma=${NHOM}`);
    const x = dung();
    expect(x.o.value).toBe(NHOM);
    expect(x.che()).toBe(true);
  });

  it("mã máy chủ báo sai thì hiện lại để sửa", async () => {
    mocks.vaoBangMa.mockResolvedValue({ ok: false, data: null, errors: [{ code: "vao.ma_sai" }] });
    const x = dung();
    x.vao(); x.go(MA); x.roi();
    expect(x.che()).toBe(true);
    await act(async () => { x.d.querySelector("form")!.requestSubmit(); });
    expect(x.o.value).toBe(NHOM);
    expect(x.che()).toBe(false);
  });

  it("lỗi không phải do mã thì vẫn che", async () => {
    mocks.vaoBangMa.mockResolvedValue({ ok: false, data: null, errors: [{ code: "vao.thu_lai_sau" }] });
    const x = dung();
    x.vao(); x.go(MA); x.roi();
    await act(async () => { x.d.querySelector("form")!.requestSubmit(); });
    expect(x.d.querySelector('[role="alert"]')).not.toBeNull();
    expect(x.che()).toBe(true);
  });

  it("phím không đổi mã thì không hiện mã đang che", () => {
    const x = dung();
    x.vao(); x.go(MA); x.roi(); x.vao();
    x.go(`${NHOM} `);
    expect(x.o.value).toBe(NHOM);
    expect(x.che()).toBe(true);
  });

  it("D4: không địa chỉ, lời gọi mạng, sự kiện đo lường hay ảnh chụp phiên nào mang mã", () => {
    const ra: unknown[] = [];
    const ghi = (...a: unknown[]) => { ra.push(a); return Promise.resolve(new Response()); };
    vi.stubGlobal("fetch", vi.fn(ghi));
    Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: vi.fn(ghi) });
    const nghe = vi.spyOn(window, "dispatchEvent").mockImplementation((e) => { if (e instanceof CustomEvent) ra.push(e.detail); return true; });
    window.history.replaceState(null, "", `/vi/vao#ma=${NHOM}`);
    const doiDiaChi = [vi.spyOn(window.history, "replaceState"), vi.spyOn(window.history, "pushState")];
    const x = dung();
    x.vao(); x.roi(); bam(x.nut()); bam(x.nut()); x.go(MA.slice(0, -1)); x.go(MA); x.roi();
    const daGui = JSON.stringify([ra, window.location.href, ...doiDiaChi.map((s) => s.mock.calls)]);
    for (const manh of [MA, NHOM, NHOM.slice(0, 9), MA.slice(-8)]) expect(daGui).not.toContain(manh);
    nghe.mockRestore();
    const cfg = cauHinhPostHog("phc_1234567890abcdef1234567890", "https://eu.i.posthog.com", "production");
    expect(cfg?.tuyChon).toMatchObject({ autocapture: false, disable_session_recording: true, mask_all_element_attributes: true });
  });
});
