// @vitest-environment jsdom
import { NextIntlClientProvider } from "next-intl";
import { act, createElement as h, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import vi_ from "../messages/vi.json";
import DangKyForm from "../src/components/dang_ky/DangKyForm";
import type { ClbDangKy, Phieu } from "../src/lib/hoc_ky/phieu_dang_ky";

// BT9: phiếu đã nộp mà còn thay đổi chưa gửi thì phải nói ra, cho nộp lại ở mọi bước, và hỏi lại trước khi rời trang.
const may = vi.hoisted(() => ({ luu: vi.fn() }));
vi.mock("@/app/[locale]/s/[org]/actions", () => ({ luuDangKy: may.luu }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {} }) }));
vi.mock("@/i18n/navigation", () => ({ Link: (p: { children: ReactNode; href: string }) => h("a", { href: p.href }, p.children) }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const NGAY = [{ id: "t2", label: "Thứ Hai" }];
const CLB: ClbDangKy[] = [
  { id: "a", day_id: "t2", name: "Robot", description: "", type: "LIMITED" },
  { id: "b", day_id: "t2", name: "Cờ vua", description: "", type: "LIMITED" },
];
const BAN: Phieu = { t2: { thuTu: ["a", "b"], huyChuong: { a: "GOLD", b: "SILVER" }, laMacDinh: true } };

let goc: ReturnType<typeof createRoot> | null = null;
let hop: HTMLElement;
const dung = (trangThaiDau: "draft" | "submitted" = "submitted") => {
  hop = document.body.appendChild(document.createElement("div"));
  goc = createRoot(hop);
  const form = h(DangKyForm, { termId: "k", ngay: NGAY, clb: CLB, ban: BAN, trangThaiDau, choDau: {}, hanDong: null, bayDau: 0 });
  act(() => goc!.render(h(NextIntlClientProvider, { locale: "vi", messages: vi_ as never, timeZone: "UTC", children: form })));
};
const nut = (chu: string) => [...hop.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === chu || chuThay(b) === chu);
/** Chữ đang hiện của một phần tử: bỏ phần chỉ dành cho trình đọc màn hình. */
const chuThay = (el: Element) => { const c = el.cloneNode(true) as Element; c.querySelectorAll(".visually-hidden, [aria-hidden=true]").forEach((x) => x.remove()); return c.textContent!.trim(); };
const bam = async (chu: string) => { const b = nut(chu); expect(b, `không thấy nút «${chu}»`).toBeDefined(); await act(async () => { b!.click(); }); };
/** Những câu báo (role=status, role=alert) đang hiện. */
const baoRa = () => [...hop.querySelectorAll('[role="status"], [role="alert"]')].map(chuThay).join(" | ");
const roiTrang = () => { const e = new Event("beforeunload", { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; };
/** Sang bước xếp thứ tự rồi đẩy «Robot» xuống. */
const doiThuTu = async () => { if (nut("Sửa buổi này")) await bam("Sửa buổi này"); await bam("Tiếp tục"); await bam("Đưa Robot xuống một bậc"); };

beforeEach(() => { vi.useFakeTimers(); may.luu.mockReset().mockResolvedValue({ ok: true, data: {}, errors: [] }); });
afterEach(() => { act(() => goc?.unmount()); document.body.innerHTML = ""; vi.useRealTimers(); vi.restoreAllMocks(); });

describe("BT9: phiếu đã nộp, chưa đổi gì", () => {
  it("báo đã nộp và không hỏi khi rời trang", () => {
    dung();
    expect(baoRa()).toContain("Phiếu đã nộp.");
    expect(roiTrang()).toBe(false);
  });
});

describe("BT9: phiếu đã nộp rồi đổi thứ tự", () => {
  it("không còn câu báo nào nói đã nộp; nói thay đổi chưa gửi; không tự gửi đè", async () => {
    dung();
    await doiThuTu();
    await act(async () => { vi.advanceTimersByTime(10_000); });
    expect(baoRa()).not.toContain("Phiếu đã nộp.");
    expect(baoRa()).toContain("Thay đổi chưa được nộp");
    expect(may.luu).not.toHaveBeenCalled();
  });

  it("đóng hoặc tải lại trang thì trình duyệt hỏi lại", async () => {
    dung();
    await doiThuTu();
    expect(roiTrang()).toBe(true);
  });

  it("bấm liên kết trong app thì hỏi; ở lại thì không đi; liên kết VI / EN không hỏi", async () => {
    dung();
    await doiThuTu();
    const hoi = vi.spyOn(window, "confirm").mockReturnValue(false);
    const bamA = (a: HTMLAnchorElement) => { const e = new MouseEvent("click", { bubbles: true, cancelable: true }); a.dispatchEvent(e); return e.defaultPrevented; };
    expect(bamA(hop.querySelector<HTMLAnchorElement>('a[href="/how-it-works"]')!)).toBe(true);
    expect(hoi).toHaveBeenCalledOnce();
    const doi = document.body.appendChild(document.createElement("div"));
    doi.className = "lang-switch";
    doi.innerHTML = '<a href="/en/s/x">EN</a>';
    bamA(doi.querySelector("a")!);
    expect(hoi).toHaveBeenCalledOnce();
  });

  it("đổi về đúng như đã nộp thì lại báo đã nộp và thôi hỏi", async () => {
    dung();
    await doiThuTu();
    await bam("Đưa Robot lên một bậc");
    expect(baoRa()).toContain("Phiếu đã nộp.");
    expect(roiTrang()).toBe(false);
  });

  it("nộp lại được ngay ở bước đang đứng; xong thì báo đã nộp và thôi hỏi", async () => {
    dung();
    await doiThuTu();
    await bam("Nộp lại");
    expect(may.luu).toHaveBeenCalledOnce();
    expect(may.luu.mock.calls[0][1][0].clubs).toEqual(["b", "a"]);
    expect(may.luu.mock.calls[0][2]).toBe(true);
    expect(baoRa()).toContain("Phiếu đã nộp.");
    expect(baoRa()).not.toContain("Thay đổi chưa được nộp");
    expect(roiTrang()).toBe(false);
  });

  it("đổi tiếp trong lúc đang gửi thì vẫn còn là chưa gửi", async () => {
    let xong!: (v: unknown) => void;
    may.luu.mockReturnValue(new Promise((r) => { xong = r; }));
    dung();
    await doiThuTu();
    await bam("Nộp lại");
    await bam("Đưa Robot lên một bậc");
    await act(async () => { xong({ ok: true, data: {}, errors: [] }); });
    expect(baoRa()).not.toContain("Phiếu đã nộp.");
    expect(roiTrang()).toBe(true);
  });
});

describe("BT9: bản nháp", () => {
  it("chưa kịp lưu thì hỏi khi rời trang; lưu xong thì thôi", async () => {
    dung("draft");
    await doiThuTu();
    expect(roiTrang()).toBe(true);
    await act(async () => { vi.advanceTimersByTime(1500); });
    expect(may.luu).toHaveBeenCalledOnce();
    expect(roiTrang()).toBe(false);
  });
});

describe("LG11: hai bước rồi nộp", () => {
  it("sửa mà chưa đổi gì thì Quay lại về phiếu đã nộp; đã đổi thì không", async () => {
    dung();
    await bam("Sửa buổi này");
    await bam("Quay lại");
    expect(nut("Sửa buổi này")).toBeDefined();
    await doiThuTu();
    await bam("Quay lại");
    expect(nut("Quay lại")!.disabled).toBe(true);
  });
  it("máy chủ từ chối thì ở lại bước có nút nộp và nói vì sao; phiếu không hiện như đã nộp", async () => {
    may.luu.mockResolvedValue({ ok: false, data: null, errors: [{ code: "loi_chung" }] });
    dung("draft");
    await bam("Tiếp tục");
    await bam("Nộp phiếu");
    expect(hop.querySelector('.action-bar [role="alert"]')!.textContent).not.toBe("");
    expect(nut("Nộp phiếu")).toBeDefined();
    expect(hop.querySelector(".reg-review")).toBeNull();
  });
});

describe("BT12: in hoặc lưu phiếu đã nộp", () => {
  it("LG11: mở lại phiếu đã nộp thì thấy ngay phiếu đó, có nút in", async () => {
    const in_ = vi.fn();
    window.print = in_;
    dung();
    expect(hop.querySelectorAll(".reg-review")).toHaveLength(1);
    expect(hop.querySelector(".btn-primary")).toBeNull();
    await bam("In hoặc lưu phiếu đã nộp");
    expect(in_).toHaveBeenCalledOnce();
  });
  it("bản nháp hoặc còn thay đổi chưa gửi thì không có nút in", async () => {
    dung("draft");
    await bam("Tiếp tục");
    expect(nut("In hoặc lưu phiếu đã nộp")).toBeUndefined();
    act(() => goc!.unmount());
    document.body.innerHTML = "";
    dung();
    await doiThuTu();
    expect(nut("In hoặc lưu phiếu đã nộp")).toBeUndefined();
  });
});
