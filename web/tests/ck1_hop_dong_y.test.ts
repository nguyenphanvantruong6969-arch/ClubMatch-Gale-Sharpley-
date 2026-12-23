// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { act } from "react";
import { NextIntlClientProvider } from "next-intl";
import vi_ from "../messages/vi.json";

vi.mock("@/i18n/navigation", () => ({ Link: ({ href, children }: { href: string; children: React.ReactNode }) => createElement("a", { href }, children) }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

import BangDongYCookie from "@/components/BangDongYCookie";
import NutCaiDatCookie from "@/components/NutCaiDatCookie";
import { SU_KIEN_DONG_Y_DOI, TEN_COOKIE_DONG_Y, docDongY } from "@/lib/dong_y_cookie/dong_y";

let goc: HTMLDivElement;
let root: Root;
async function dung(nav: Record<string, unknown> = {}) {
  for (const [k, v] of Object.entries(nav)) Object.defineProperty(navigator, k, { value: v, configurable: true });
  await act(async () => {
    root.render(createElement(NextIntlClientProvider, { locale: "vi", messages: vi_ } as never, createElement(BangDongYCookie), createElement(NutCaiDatCookie)));
  });
  await act(async () => { await new Promise((r) => setTimeout(r, 5)); });
}
const nut = (chu: string) => [...goc.querySelectorAll("button")].find((b) => b.textContent === chu) as HTMLButtonElement | undefined;
const bam = async (b?: HTMLButtonElement) => { expect(b).toBeTruthy(); await act(async () => { b!.click(); }); };
const xoaCookie = () => { for (const c of document.cookie.split(";")) document.cookie = `${c.split("=")[0].trim()}=; Max-Age=0; Path=/`; };

beforeEach(() => {
  xoaCookie();
  for (const k of ["globalPrivacyControl", "doNotTrack"]) Object.defineProperty(navigator, k, { value: undefined, configurable: true });
  goc = document.createElement("div");
  document.body.append(goc);
  root = createRoot(goc);
});
afterEach(() => { act(() => root.unmount()); goc.remove(); });

describe("CK1: hộp đồng ý, các tình huống người dùng", () => {
  it("lần đầu vào: hiện hộp; từ chối và chấp nhận cùng class, cùng cấp; chưa ghi gì", async () => {
    await dung();
    expect(goc.querySelector(".cookie-bar")).toBeTruthy();
    expect(document.cookie).not.toContain(TEN_COOKIE_DONG_Y);
    expect(nut("Từ chối tất cả")!.className).toBe(nut("Chấp nhận tất cả")!.className);
    expect(nut("Từ chối tất cả")!.parentElement).toBe(nut("Chấp nhận tất cả")!.parentElement);
  });

  it("từ chối tất cả: ghi pt0, báo sự kiện, đóng hộp", async () => {
    await dung();
    const sk = vi.fn();
    window.addEventListener(SU_KIEN_DONG_Y_DOI, sk);
    await bam(nut("Từ chối tất cả"));
    expect(docDongY(document.cookie, Date.now())?.phanTich).toBe(false);
    expect(sk).toHaveBeenCalledTimes(1);
    expect(goc.querySelector(".cookie-bar")).toBeNull();
    window.removeEventListener(SU_KIEN_DONG_Y_DOI, sk);
  });

  it("chấp nhận tất cả: ghi pt1", async () => {
    await dung();
    await bam(nut("Chấp nhận tất cả"));
    expect(docDongY(document.cookie, Date.now())?.phanTich).toBe(true);
  });

  it("chọn từng loại: ô đo lường KHÔNG tick sẵn, ô thiết yếu khoá; lưu mà không tick thì là từ chối", async () => {
    await dung();
    await bam(nut("Chọn từng loại"));
    const o = [...goc.querySelectorAll<HTMLInputElement>("input[type=checkbox]")];
    expect(o).toHaveLength(2);
    expect(o[0].checked && o[0].disabled).toBe(true);
    expect(o[1].checked).toBe(false);
    await bam(nut("Lưu lựa chọn"));
    expect(docDongY(document.cookie, Date.now())?.phanTich).toBe(false);
  });

  it("chọn từng loại rồi tick đo lường và lưu: pt1", async () => {
    await dung();
    await bam(nut("Chọn từng loại"));
    await act(async () => { goc.querySelectorAll<HTMLInputElement>("input[type=checkbox]")[1].click(); });
    await bam(nut("Lưu lựa chọn"));
    expect(docDongY(document.cookie, Date.now())?.phanTich).toBe(true);
  });

  it("đã có lựa chọn còn hạn: không hiện hộp (không làm phiền)", async () => {
    document.cookie = `${TEN_COOKIE_DONG_Y}=v1.pt0.t${Math.floor(Date.now() / 1000)}; Path=/`;
    await dung();
    expect(goc.querySelector(".cookie-bar")).toBeNull();
  });

  it("cookie hết hạn hoặc hỏng: hỏi lại", async () => {
    document.cookie = `${TEN_COOKIE_DONG_Y}=v1.pt1.t1000; Path=/`;
    await dung();
    expect(goc.querySelector(".cookie-bar")).toBeTruthy();
  });

  it("rút lại: nút chân trang mở lại hộp, hiện đúng lựa chọn cũ, đổi sang tắt được trong 2 cú bấm", async () => {
    document.cookie = `${TEN_COOKIE_DONG_Y}=v1.pt1.t${Math.floor(Date.now() / 1000)}; Path=/`;
    await dung();
    await bam(nut("Cài đặt cookie"));
    const o = goc.querySelectorAll<HTMLInputElement>("input[type=checkbox]")[1];
    expect(o.checked).toBe(true);
    await bam(nut("Từ chối tất cả"));
    expect(docDongY(document.cookie, Date.now())?.phanTich).toBe(false);
    // PX24: không còn thanh nào trên trang; lời xác nhận chỉ cho trình đọc màn hình
    expect(goc.querySelector(".cookie-bar")).toBeNull();
    expect(goc.querySelector("[role=status].visually-hidden")?.textContent).toContain("Đã lưu lựa chọn");
  });

  it("trình duyệt gửi GPC: ô đo lường bị khoá và tắt; «Chấp nhận tất cả» vẫn không bật đo lường", async () => {
    await dung({ globalPrivacyControl: true });
    await bam(nut("Chọn từng loại"));
    const o = goc.querySelectorAll<HTMLInputElement>("input[type=checkbox]")[1];
    expect(o.disabled).toBe(true);
    expect(o.checked).toBe(false);
    await bam(nut("Chấp nhận tất cả"));
    expect(docDongY(document.cookie, Date.now())?.phanTich).toBe(false);
  });

  it("có lời nhắc em dưới 16 tuổi hỏi phụ huynh, và đường dẫn tới chính sách", async () => {
    await dung();
    expect(goc.textContent).toContain("dưới 16 tuổi");
    expect(goc.querySelector('a[href="/privacy"]')).toBeTruthy();
  });
});
