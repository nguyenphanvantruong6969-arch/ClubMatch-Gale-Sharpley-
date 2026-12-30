/** NM6 (Truong, 2026-12-30, ảnh bút đỏ): ngày viết DD/MM/YYYY ở mọi nơi, kể cả trong ô chọn ngày; bỏ các dòng nhỏ. */
// @vitest-environment jsdom
import { readdirSync, readFileSync } from "node:fs";
import { act, createElement as h } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import ONgay from "../src/components/bieu_mau/ONgay";
import { ngayGio } from "../src/i18n/ngay_gio";
import { docNgay, themDau, vietNgay } from "../src/lib/giao_dien/o_ngay";
import { bocLoiVan } from "./ve_co_loi_van";

describe("NM6: ngày viết DD/MM/YYYY", () => {
  it("ngày ngắn và ngày vừa đều đủ hai chữ số và bốn chữ số năm, ở cả hai ngôn ngữ", () => {
    for (const dateStyle of ["short", "medium"] as const) {
      expect(ngayGio("vi", { dateStyle, timeStyle: "short", timeZone: "UTC" })("2027-01-02T17:00:00Z")).toBe("17:00 02/01/2027");
      expect(ngayGio("en", { dateStyle, timeZone: "UTC" })("2027-01-02T17:00:00Z")).toBe("02/01/2027");
    }
  });
  it("đọc và viết ngày", () => {
    expect([vietNgay("2026-12-30"), vietNgay("2026-12-30T17:05"), vietNgay("")]).toEqual(["30/12/2026", "30/12/2026 17:05", ""]);
    for (const s of ["30/12/2026", "30-12-2026", "30122026", "2026-12-30", " 30/12/2026 "]) expect(docNgay(s, false), s).toBe("2026-12-30");
    expect(docNgay("2/1/2027", false)).toBe("2027-01-02");
    for (const s of ["12/30/2026", "31/02/2026", "30/12/26", "30/12", "abc", ""]) expect(docNgay(s, false), s).toBeNull();
    expect(docNgay("30/12/2026 7:05", true)).toBe("2026-12-30T07:05");
    for (const s of ["30/12/2026", "30/12/2026 25:00", "30/12/2026 10:60"]) expect(docNgay(s, true), s).toBeNull();
    expect([themDau("30", false), themDau("30/12", false), themDau("30/12/2026", false), themDau("30/12/2026", true), themDau("30/12/2026 17", true)])
      .toEqual(["30/", "30/12/", "30/12/2026", "30/12/2026 ", "30/12/2026 17:"]);
  });
  it("không trang nào còn dùng thẳng ô ngày của trình duyệt", () => {
    const tep = (readdirSync("src", { recursive: true }) as string[]).filter((f) => f.endsWith(".tsx") && !f.endsWith("bieu_mau/ONgay.tsx"));
    for (const f of tep) expect(readFileSync(`src/${f}`, "utf8"), f).not.toMatch(/type="(date|datetime-local)"/);
  });
});

describe("NM6: ô ngày", () => {
  let hop: HTMLElement, goc: Root;
  beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; hop = document.body.appendChild(document.createElement("div")); goc = createRoot(hop); });
  afterEach(() => { act(() => goc.unmount()); hop.remove(); });
  const dung = (p: object) => { act(() => goc.render(bocLoiVan(h("form", null, h(ONgay, { id: "o", name: "ngay", ...p }))))); };
  const go = (gia: string) => act(() => {
    const o = hop.querySelector<HTMLInputElement>("#o")!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(o, gia);
    o.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const gui = () => new FormData(hop.querySelector("form")!).getAll("ngay");
  it("người xem thấy DD/MM/YYYY, máy chủ vẫn nhận dạng cũ, chỉ một giá trị", () => {
    dung({ defaultValue: "2026-12-30" });
    expect(hop.querySelector<HTMLInputElement>("#o")!.value).toBe("30/12/2026");
    expect(gui()).toEqual(["2026-12-30"]);
    go("02/01/2027");
    expect(gui()).toEqual(["2027-01-02"]);
  });
  it("gõ sai thì không gửi được và có câu nhắc; xoá trắng ô không bắt buộc thì gửi được", () => {
    dung({ defaultValue: "2026-12-30" });
    go("12/30/2026");
    expect(gui()).toEqual([""]);
    expect(hop.querySelector("form")!.checkValidity()).toBe(false);
    expect(hop.querySelector<HTMLInputElement>("#o")!.validationMessage).toContain("30/12/2026");
    go("");
    expect(hop.querySelector("form")!.checkValidity()).toBe(true);
  });
  it("có giờ", () => {
    dung({ gio: true, defaultValue: "2026-12-30T17:00" });
    expect(hop.querySelector<HTMLInputElement>("#o")!.value).toBe("30/12/2026 17:00");
    go("31/12/2026 08:30");
    expect(gui()[0]).toContain("2026-12-31T08:30");
  });
});

describe("NM6: hàng gấp trên trang điểm danh không có dòng nhỏ đếm số hay báo trống", () => {
  it.each(["diem_danh/LichSuDiemDanh", "cong_cu_clb/BanCanSuMuc"])("%s", (f) => {
    expect(readFileSync(`src/components/${f}.tsx`, "utf8")).not.toContain("tinhTrang=");
  });
});
