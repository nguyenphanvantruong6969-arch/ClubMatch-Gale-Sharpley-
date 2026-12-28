// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, createElement, type ComponentProps } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DaiThe from "@/components/trang/DaiThe";

// VL3 (Truong, 2026-12-28): "mấy cái trong ô trắng biến thành mỗi cái 1 card slide qua lại".
const css = readFileSync(join(__dirname, "..", "src/components/trang/DaiThe.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("VL3: dải thẻ trượt", () => {
  let goc: HTMLElement, dong: () => void;
  const dai = () => goc.querySelector<HTMLElement>(".dt-dai")!;
  const nut = (n: string) => goc.querySelector<HTMLButtonElement>(`button[aria-label="${n}"]`)!;
  const cuonToi = (x: number) => act(() => { dai().scrollLeft = x; dai().dispatchEvent(new Event("scroll")); });
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(2000);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1000);
    vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(function (this: HTMLElement) { return [...(this.parentElement?.children ?? [])].indexOf(this) * 340; });
    goc = document.body.appendChild(document.createElement("div"));
    const r = createRoot(goc);
    act(() => r.render(createElement(DaiThe, { truoc: "Thẻ trước", sau: "Thẻ sau" } as ComponentProps<typeof DaiThe>, [1, 2, 3].map((i) => createElement("li", { key: i }, i)))));
    dai().scrollBy = vi.fn() as never;
    dong = () => { act(() => r.unmount()); goc.remove(); };
  });
  afterEach(() => { dong(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it("nút trượt đúng một thẻ, cả hai chiều", () => {
    act(() => nut("Thẻ sau").click());
    expect(dai().scrollBy).toHaveBeenLastCalledWith({ left: 340 });
    cuonToi(340);
    act(() => nut("Thẻ trước").click());
    expect(dai().scrollBy).toHaveBeenLastCalledWith({ left: -340 });
  });
  it("ở hai đầu, nút hết thẻ báo tắt nhưng vẫn giữ được bàn phím", () => {
    expect([nut("Thẻ trước"), nut("Thẻ sau")].map((n) => n.getAttribute("aria-disabled"))).toEqual(["true", "false"]);
    act(() => nut("Thẻ trước").click());
    expect(dai().scrollBy).not.toHaveBeenCalled();
    cuonToi(1000);
    expect([nut("Thẻ trước"), nut("Thẻ sau")].map((n) => n.getAttribute("aria-disabled"))).toEqual(["false", "true"]);
    expect(nut("Thẻ sau").disabled).toBe(false);
  });
  it("nút chỉ còn mũi tên, nằm giữa, không khung không nền", () => {
    expect(css).toMatch(/\.dt-nut \{[^}]*justify-content: center/);
    expect(css).toMatch(/\.dt-nut \.icon-btn, [^{]*\{ background: none; border-color: transparent; \}/);
  });
  it("mép còn thẻ thì mờ, hết thẻ thì rõ; lớp mờ không chặn tay và không phủ thẻ đang đọc", () => {
    const mep = () => [...goc.querySelectorAll(".dt-mo")].map((m) => m.getAttribute("data-het"));
    expect(mep()).toEqual(["true", "false"]);
    cuonToi(340);
    expect(mep()).toEqual(["false", "false"]);
    cuonToi(1000);
    expect(mep()).toEqual(["false", "true"]);
    expect(css).toMatch(/\.dt-mo \{[^}]*inline-size: var\(--dt-mep\); pointer-events: none/);
    expect(css).toContain("scroll-padding-inline: var(--dt-mep)");
  });
  it("máy cảm ứng chỉ vuốt, không hiện mũi tên", () => {
    expect(css).toMatch(/@media \(hover: none\) and \(pointer: coarse\) \{ \.dt-nut \{ display: none; \} \}/);
  });
  it("bàn phím vào được dải; không tự chạy; giảm chuyển động thì nhảy thẳng", () => {
    expect(dai().tabIndex).toBe(0);
    expect(css).not.toMatch(/animation|infinite/);
    expect(css.match(/scroll-behavior: smooth/g)).toHaveLength(1);
    expect(css.slice(css.indexOf("prefers-reduced-motion: no-preference"))).toContain("scroll-behavior: smooth");
  });
});
