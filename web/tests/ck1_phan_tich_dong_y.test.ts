// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement, act } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const ph = vi.hoisted(() => ({ __loaded: false, init: vi.fn(), capture: vi.fn(), opt_in_capturing: vi.fn(), opt_out_capturing: vi.fn() }));
vi.mock("posthog-js", () => ({ default: ph }));
vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_" + "a".repeat(30));
vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://eu.i.posthog.com");

import PhanTich from "@/components/PhanTich";
import { SU_KIEN_DONG_Y_DOI, TEN_COOKIE_DONG_Y } from "@/lib/dong_y_cookie/dong_y";
import { TEN_SU_KIEN_DOM } from "@/lib/phan_tich/su_kien";

let root: Root;
const dat = (pt: 0 | 1) => { document.cookie = `${TEN_COOKIE_DONG_Y}=v1.pt${pt}.t${Math.floor(Date.now() / 1000)}; Path=/`; };
const doi = async () => { await act(async () => { window.dispatchEvent(new CustomEvent(SU_KIEN_DONG_Y_DOI)); await vi.advanceTimersByTimeAsync(1700); await vi.dynamicImportSettled(); await vi.advanceTimersByTimeAsync(10); }); };
const dung = async () => {
  await act(async () => { root.render(createElement(PhanTich)); });
  await act(async () => { await vi.advanceTimersByTimeAsync(1700); await vi.dynamicImportSettled(); await vi.advanceTimersByTimeAsync(10); });
};

beforeEach(() => {
  vi.useFakeTimers();
  for (const c of document.cookie.split(";")) document.cookie = `${c.split("=")[0].trim()}=; Max-Age=0; Path=/`;
  delete (window as unknown as Record<string, unknown>).requestIdleCallback;
  Object.defineProperty(navigator, "globalPrivacyControl", { value: undefined, configurable: true });
  Object.defineProperty(navigator, "doNotTrack", { value: undefined, configurable: true });
  ph.__loaded = false;
  ph.init.mockImplementation(() => { ph.__loaded = true; });
  Object.values(ph).forEach((f) => typeof f === "function" && "mockClear" in f && (f as ReturnType<typeof vi.fn>).mockClear());
  root = createRoot(document.createElement("div"));
});
afterEach(() => {
  act(() => root.unmount());
  vi.useRealTimers();
});

describe("CK1: PostHog chỉ chạy khi đã đồng ý", () => {
  it("chưa trả lời: không tải, không gửi", async () => {
    await dung();
    expect(ph.init).not.toHaveBeenCalled();
    await act(async () => { window.dispatchEvent(new CustomEvent(TEN_SU_KIEN_DOM, { detail: "vao_trang" })); });
    expect(ph.capture).not.toHaveBeenCalled();
  });
  it("đã từ chối: không tải", async () => {
    dat(0);
    await dung();
    expect(ph.init).not.toHaveBeenCalled();
  });
  it("đã đồng ý nhưng trình duyệt gửi GPC: không tải", async () => {
    dat(1);
    Object.defineProperty(navigator, "globalPrivacyControl", { value: true, configurable: true });
    await dung();
    expect(ph.init).not.toHaveBeenCalled();
  });
  it("đã đồng ý: tải một lần", async () => {
    dat(1);
    await dung();
    expect(ph.init).toHaveBeenCalledTimes(1);
  });
  it("đồng ý ngay trên trang (không tải lại): bắt đầu; rồi rút lại: dừng ngay", async () => {
    await dung();
    expect(ph.init).not.toHaveBeenCalled();
    dat(1);
    await doi();
    expect(ph.init).toHaveBeenCalledTimes(1);
    dat(0);
    await doi();
    expect(ph.opt_out_capturing).toHaveBeenCalled();
  });
  it("đồng ý lại sau khi rút: bật lại, không init hai lần", async () => {
    dat(1);
    await dung();
    dat(0);
    await doi();
    dat(1);
    await doi();
    expect(ph.init).toHaveBeenCalledTimes(1);
    expect(ph.opt_in_capturing).toHaveBeenCalled();
  });
});
