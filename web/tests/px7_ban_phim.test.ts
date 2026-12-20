// @vitest-environment jsdom
// PX7: thử bàn phím của bảng lệnh trong jsdom (mở bằng Ctrl+K và ⌘K, mũi tên, Enter, Esc, trả focus).
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { act } from "react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import vi_ from "../messages/vi.json";
import BangLenhGoi from "../src/components/bang_lenh/BangLenhGoi";
import { mucTheoVaiTro } from "../src/lib/bang_lenh/muc";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

// jsdom chưa có showModal / close của <dialog>: mô phỏng đúng phần cần (thuộc tính open + sự kiện close).
beforeEach(() => {
  push.mockClear();
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function () {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

const muc = mucTheoVaiTro("a", "vi", "truong-a", vi_.px7.muc as Record<string, string>);
let goc: HTMLElement; let root: Root; let nut: HTMLButtonElement;

async function dung() {
  nut = document.createElement("button"); nut.textContent = "trang"; document.body.append(nut); nut.focus();
  goc = document.createElement("div"); document.body.append(goc);
  root = createRoot(goc);
  await act(async () => {
    root.render(createElement(NextIntlClientProvider as never, { locale: "vi", messages: { px7: vi_.px7 } }, createElement(BangLenhGoi, { muc })));
  });
}
const phim = (init: KeyboardEventInit, muc?: Element) => act(async () => { (muc ?? window).dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init })); });
const hop = () => document.querySelector("dialog");
const input = () => document.querySelector<HTMLInputElement>("input[role=combobox]")!;
const chon = () => document.getElementById(input().getAttribute("aria-activedescendant")!)?.textContent ?? "";
/** Chờ phần nặng (nạp trễ) xuất hiện, tối đa 3 giây: không phụ thuộc máy chậm hay nhanh. */
async function choHop() { for (let i = 0; i < 150 && !document.querySelector("dialog"); i++) await act(async () => { await new Promise((r) => setTimeout(r, 20)); }); }
async function moBang() { await phim({ key: "k", ctrlKey: true }); await choHop(); }

afterEach(async () => { await act(async () => root.unmount()); document.body.innerHTML = ""; });

describe("PX7 bàn phím", () => {
  it("Ctrl+K mở bảng, hộp thoại gốc có open và ô nhập là combobox có focus", async () => {
    await dung();
    expect(hop()).toBeNull();
    await moBang();
    expect(hop()?.hasAttribute("open")).toBe(true);
    expect(input().getAttribute("role")).toBe("combobox");
    expect(document.activeElement).toBe(input());
  });
  it("⌘K (Meta) cũng mở; Ctrl+Shift+K và K đơn thì không", async () => {
    await dung();
    await phim({ key: "k", ctrlKey: true, shiftKey: true });
    await phim({ key: "k" });
    expect(hop()).toBeNull();
    await phim({ key: "k", metaKey: true });
    await choHop();
    expect(hop()).not.toBeNull();
  });
  it("↓ ↑ đổi mục đang chọn (quay vòng), Home / End nhảy", async () => {
    await dung(); await moBang();
    const dau = chon();
    await phim({ key: "ArrowDown" }, input());
    const hai = chon();
    expect(hai).not.toBe(dau);
    await phim({ key: "ArrowUp" }, input());
    expect(chon()).toBe(dau);
    await phim({ key: "ArrowUp" }, input());
    expect(chon()).toBe(document.querySelectorAll("[role=option]")[muc.length - 1].textContent);
    await phim({ key: "Home" }, input());
    expect(chon()).toBe(dau);
  });
  it("gõ để lọc rồi Enter mở đúng trang và đóng bảng", async () => {
    await dung(); await moBang();
    await act(async () => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      set.call(input(), "thanh vien");
      input().dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(document.querySelectorAll("[role=option]").length).toBe(1);
    await phim({ key: "Enter" }, input());
    expect(push).toHaveBeenCalledWith("/a/truong-a/thanh-vien");
    expect(hop()).toBeNull();
  });
  it("Esc (sự kiện close của hộp thoại) đóng bảng và trả focus về nơi đã mở", async () => {
    await dung(); await moBang();
    expect(document.activeElement).toBe(input());
    await act(async () => { hop()!.dispatchEvent(new Event("close")); });
    expect(hop()).toBeNull();
    expect(document.activeElement).toBe(nut);
    expect(push).not.toHaveBeenCalled();
  });
  it("Ctrl+K lần hai đóng bảng", async () => {
    await dung(); await moBang();
    await phim({ key: "k", ctrlKey: true });
    expect(hop()).toBeNull();
    expect(document.activeElement).toBe(nut);
  });
});
