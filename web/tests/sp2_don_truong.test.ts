// @vitest-environment jsdom
/** SP2 lô B: đơn đăng ký trường kiểm trước rồi mới gửi. B7 (thẳng mép) kiểm bằng Chromium ở `scripts/kiem-trang-cong.mjs`. */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { NextIntlClientProvider } from "next-intl";
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import tin from "../messages/vi.json";
import { luotGui, SO_NGAY_DON, TOI_DA_DON } from "../src/lib/truong/dang_ky";

const mocks = vi.hoisted(() => ({ layPhien: vi.fn(), rpc: vi.fn(), redirect: vi.fn((u: string) => { throw new Error(`redirect:${u}`); }) }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/i18n/navigation", () => ({ getPathname: ({ href }: { href: string }) => href }));
vi.mock("@/lib/auth/phien", () => ({ layPhien: mocks.layPhien }));

import { guiDonAction } from "../src/app/[locale]/register-school/actions";
import DonTruongForm from "../src/components/truong/DonTruongForm";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const GIA = { ten: "THPT Mẫu", slug: "", tinh: "Hà Nội", chuc_vu: "Phó hiệu trưởng", so_hs: "800", ghi_chu: "thpt-vidu.edu.vn" };
const bieuMau = () => {
  const f = new FormData();
  f.set("locale", "vi");
  for (const [k, v] of Object.entries(GIA)) f.set(k, v);
  return f;
};

let goc: ReturnType<typeof createRoot> | null = null;
beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  mocks.layPhien.mockResolvedValue({ rest: { rpc: mocks.rpc } });
});
afterEach(() => { vi.restoreAllMocks(); act(() => goc?.unmount()); document.body.innerHTML = ""; mocks.rpc.mockReset(); });

function dung(props: Partial<Parameters<typeof DonTruongForm>[0]> = {}) {
  const action = props.action ?? vi.fn(async () => null);
  const d = document.body.appendChild(document.createElement("div"));
  goc = createRoot(d);
  act(() => goc!.render(h(NextIntlClientProvider, {
    locale: "vi", timeZone: "Asia/Ho_Chi_Minh", messages: tin as never,
    children: h(DonTruongForm, { locale: "vi", con: 3, tuChoi: null, ...props, action }),
  })));
  return { d, action: action as ReturnType<typeof vi.fn> };
}

const o = (d: Element, ten: string) => d.querySelector<HTMLInputElement>(`[name="${ten}"]`)!;
function go(d: Element, ten: string, giaTri: string) {
  const e = o(d, ten);
  const bo = Object.getOwnPropertyDescriptor(e.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, "value")!.set!;
  act(() => { bo.call(e, giaTri); e.dispatchEvent(new Event("input", { bubbles: true })); });
}
const dien = (d: Element) => { for (const [k, v] of Object.entries(GIA)) go(d, k, v); };
const nut = (d: Element, chu: string) => [...d.querySelectorAll("button")].find((b) => b.textContent === chu);
/** Bấm chuột sau khi người dùng đã kịp đọc (mỗi lần đồng hồ nhích một giây). */
let dongHo = 0;
const bam = async (b: HTMLElement, detail = 1, sau = 1000) => { vi.spyOn(performance, "now").mockReturnValue((dongHo += sau)); await act(async () => { b.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail })); }); };

describe("SP2 lô B: hai bước", () => {
  it("B1: lần gửi đầu chỉ mở bản tóm tắt, không gọi máy chủ; đường dẫn để trống thì hiện đường dẫn sẽ tạo", async () => {
    const { d, action } = dung();
    dien(d);
    await bam(nut(d, "Kiểm tra đơn")!);
    expect(action).not.toHaveBeenCalled();
    expect(d.querySelector(".tom-tat")!.textContent).toContain("thpt-mau");
    expect(document.activeElement?.textContent).toBe("Kiểm tra trước khi gửi");
  });

  it("B1: phím Enter đi cùng đường đó, kể cả khi đang ở bước hai", async () => {
    const { d, action } = dung();
    dien(d);
    for (let i = 0; i < 2; i++) {
      const phim = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
      await act(async () => { o(d, "tinh").dispatchEvent(phim); });
      expect(phim.defaultPrevented).toBe(true);
    }
    expect(d.querySelector(".tom-tat")).not.toBeNull();
    expect(action).not.toHaveBeenCalled();
  });

  it("B2: bấm đúp không gửi; bấm một lần ở bước hai mới gửi", async () => {
    const { d, action } = dung();
    dien(d);
    await bam(nut(d, "Kiểm tra đơn")!);
    await bam(nut(d, "Gửi đơn")!, 2, 100);
    // Chạm lần hai trên điện thoại có thể không được đếm là bấm đúp: nút vừa hiện thì chưa nhận.
    await bam(nut(d, "Gửi đơn")!, 1, 100);
    expect(action).not.toHaveBeenCalled();
    await bam(nut(d, "Gửi đơn")!);
    expect(action).toHaveBeenCalledTimes(1);
  });

  it("sửa một ô hay bấm Sửa lại thì về bước một", async () => {
    const { d } = dung();
    dien(d);
    await bam(nut(d, "Kiểm tra đơn")!);
    go(d, "tinh", "Huế");
    expect(d.querySelector(".tom-tat")).toBeNull();
    await bam(nut(d, "Kiểm tra đơn")!);
    await bam(nut(d, "Sửa lại")!);
    expect(d.querySelector(".tom-tat")).toBeNull();
    expect(document.activeElement).toBe(o(d, "ten"));
  });

  it("kiểm không đạt thì con trỏ tới câu lỗi (điện thoại cũng thấy)", async () => {
    const { d } = dung();
    dien(d);
    go(d, "ten", "     ");
    await bam(nut(d, "Kiểm tra đơn")!);
    expect(d.querySelector(".tom-tat")).toBeNull();
    expect(document.activeElement?.querySelector(".notice-err")).not.toBeNull();
  });

  it("tên không tạo được đường dẫn thì dừng ở ô đường dẫn", async () => {
    const { d, action } = dung();
    dien(d);
    go(d, "ten", "!!!!");
    await bam(nut(d, "Kiểm tra đơn")!);
    expect(d.querySelector(".tom-tat")).toBeNull();
    expect(o(d, "slug").getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(o(d, "slug"));
    expect(action).not.toHaveBeenCalled();
  });

  it("B5: lý do chưa được duyệt đứng trước ô đầu tiên", () => {
    const { d } = dung({ tuChoi: { ten: "THPT Mẫu", lyDo: "Chưa xác minh được số điện thoại văn phòng." } });
    const bao = d.querySelector("form.hai-cot > .bao-don")!;
    expect(bao).toBe(d.querySelector("form.hai-cot")!.children[1]); // sau ô ẩn locale
    expect(bao.compareDocumentPosition(o(d, "ten")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(bao.textContent).toContain("Chưa xác minh được số điện thoại văn phòng.");
  });
});

describe("SP2 lô B: máy chủ báo lỗi thì giữ chữ đã gõ", () => {
  const CAC_MA = ["slug_sai", "slug_da_dung", "du_lieu_sai", "da_co_don_cho", "qua_nhieu_don", "email_chua_xac_minh", "che_do_chi_doc", "loi_chung"];

  it.each(CAC_MA)("B3: %s giữ đủ sáu giá trị", async (ma) => {
    mocks.rpc.mockResolvedValue({ ok: false, data: null, errors: [{ code: ma, params: { slug: "thpt-mau", toi_da: 3 } }] });
    const kq = await guiDonAction(null, bieuMau());
    expect(kq?.loi.code).toBe(ma);
    expect(kq?.gia).toEqual(GIA);
    const { d } = dung({ action: guiDonAction });
    dien(d);
    await bam(nut(d, "Kiểm tra đơn")!);
    await bam(nut(d, "Gửi đơn")!);
    for (const [k, v] of Object.entries(GIA)) expect(o(d, k).value, k).toBe(v);
    const oDuongDan = ma === "slug_sai" || ma === "slug_da_dung";
    expect(o(d, "slug").getAttribute("aria-invalid")).toBe(oDuongDan ? "true" : null);
    if (oDuongDan) expect(document.activeElement).toBe(o(d, "slug"));
    else expect(document.activeElement?.querySelector(".notice-err")).not.toBeNull();
    expect(d.querySelector(oDuongDan ? ".field .field-error" : ".gui-don .notice-err")).not.toBeNull();
    expect(nut(d, "Kiểm tra đơn")).toBeDefined();
  });

  it.each(["slug_da_dung", "che_do_chi_doc"])("sửa đúng chỗ thì câu lỗi %s cũ mất", async (ma) => {
    mocks.rpc.mockResolvedValue({ ok: false, data: null, errors: [{ code: ma, params: { slug: "thpt-mau" } }] });
    const { d } = dung({ action: guiDonAction });
    dien(d);
    await bam(nut(d, "Kiểm tra đơn")!);
    await bam(nut(d, "Gửi đơn")!);
    go(d, "slug", "thpt-mau-2");
    expect(d.querySelector(".field-error, .notice-err")).toBeNull();
    expect(o(d, "slug").getAttribute("aria-invalid")).toBeNull();
  });

  it("gửi được thì chuyển trang như cũ", async () => {
    mocks.rpc.mockResolvedValue({ ok: true, data: { id: "x" }, errors: [] });
    await expect(guiDonAction(null, bieuMau())).rejects.toThrow("redirect:/register-school?ok=daGuiDonTruong");
    expect(mocks.rpc).toHaveBeenCalledWith("dang_ky_truong", expect.objectContaining({ p_slug: "thpt-mau", p_so_hs: 800 }));
  });
});

describe("SP2 lô B: số lần gửi còn lại", () => {
  const NGAY = 86_400_000;
  const luc = Date.UTC(2026, 11, 26, 3);
  const don = (...tuoi: number[]) => tuoi.map((t) => ({ created_at: new Date(luc - t * NGAY).toISOString() }));

  it("B4: 0, 1, 3 đơn; đơn đủ 30 hay 31 ngày tuổi thì hết tính", () => {
    expect(luotGui([], luc)).toEqual({ con: 3, moLai: null });
    expect(luotGui(don(1), luc).con).toBe(2);
    expect(luotGui(don(29.9, 30, 31), luc).con).toBe(2);
    const het = luotGui(don(2, 20, 10), luc);
    expect(het.con).toBe(0);
    expect(het.moLai!.getTime()).toBe(luc + 10 * NGAY);
    // Hơn ba đơn (quản trị nhập tay): phải đợi tới khi chỉ còn hai.
    expect(luotGui(don(25, 20, 10, 2), luc).moLai!.getTime()).toBe(luc + 10 * NGAY);
  });

  it("B6: 3 và 30 đúng bằng hàm dang_ky_truong đang chạy", () => {
    const sql = readFileSync(join(__dirname, "../neon/migrations/20261214020000_sua_f2_danh_tinh.sql"), "utf8");
    const ham = sql.slice(sql.indexOf("function public.dang_ky_truong"), sql.indexOf("function public.ds_don_dang_ky"));
    const [, ngay, toiDa] = ham.match(/interval '(\d+) days'\) >= (\d+)/)!;
    expect([Number(toiDa), Number(ngay)]).toEqual([TOI_DA_DON, SO_NGAY_DON]);
  });
});

describe("SP2 lô B: B8 không dấu chấm than trước câu báo", () => {
  it("không `content` nào trong CSS mang dấu chấm than", () => {
    const tep = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((x) => x.endsWith(".css"));
    expect(tep.length).toBeGreaterThan(3);
    for (const t of tep) {
      const chuoi = [...readFileSync(join("src", t), "utf8").matchAll(/content:\s*("[^"]*"|'[^']*')/g)].map((m) => m[1]);
      expect(chuoi.filter((c) => c.includes("!")), t).toEqual([]);
    }
  });
  it.each(["vi", "en"])("không câu nào trong messages/%s.json mang dấu chấm than", (l) => {
    expect(readFileSync(`messages/${l}.json`, "utf8")).not.toContain("!");
  });
});
