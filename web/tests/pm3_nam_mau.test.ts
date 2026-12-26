// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import en from "../messages/en.json";
import viTin from "../messages/vi.json";
import SignInForm from "../src/components/SignInForm";
import EmptyState from "../src/components/ui/EmptyState";
import { KIA } from "../src/i18n/giu_cho";
import { LOAI_BIET } from "../src/lib/thong_bao/du_lieu";
import { chiaNhom, nhomCua, tachCau } from "../src/lib/thong_bao/nhom";

// PM3: năm mẫu màn hình (docs/phien/PM34_GIAO_THUC.md mục 2).
const may = vi.hoisted(() => ({ gui: vi.fn(), kiem: vi.fn() }));
vi.mock("@/app/[locale]/sign-in/actions", () => ({ requestOtp: may.gui, verifyOtp: may.kiem, signInWithGoogle: vi.fn(), signInWithMicrosoft: vi.fn() }));
vi.mock("@/components/TurnstileWidget", () => ({ default: () => null }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const BAY_GIO = Date.parse("2026-12-25T18:00:00Z"); // 01:00 ngày 26 ở Việt Nam
const truoc = (gio: number) => new Date(BAY_GIO - gio * 3_600_000).toISOString();
const tin = (kind: string, gio: number, doc = false) => ({ kind, created_at: truoc(gio), read_at: doc ? truoc(0) : null, id: `${kind}-${gio}` });

describe("PM3: ba nhóm thông báo", () => {
  it("«Quan trọng» chỉ gồm thông báo chưa đọc và còn trong thời hạn", () => {
    expect(nhomCua(tin("nhac_han_6h", 0.5), BAY_GIO)).toBe("quanTrong");
    expect(nhomCua(tin("nhac_han_6h", 6), BAY_GIO)).toBe("truocDo");
    expect(nhomCua(tin("moi_vao_clb", 47), BAY_GIO)).toBe("quanTrong");
    expect(nhomCua(tin("moi_vao_clb", 48), BAY_GIO)).toBe("truocDo");
    expect(nhomCua(tin("dang_nhap_thiet_bi_moi", 500), BAY_GIO)).toBe("quanTrong");
    expect(nhomCua(tin("moi_vao_clb", 0.5, true), BAY_GIO)).toBe("homNay");
    expect(nhomCua(tin("ket_qua_cong_bo", 0.5), BAY_GIO)).toBe("homNay");
    expect(nhomCua(tin("toString", 0.5), BAY_GIO)).toBe("homNay");
  });

  it("ngày là ngày Việt Nam, không phải ngày UTC", () => {
    expect(nhomCua(tin("ket_qua_cong_bo", 0.9), BAY_GIO)).toBe("homNay"); // 00:06 ngày 26
    expect(nhomCua(tin("ket_qua_cong_bo", 2), BAY_GIO)).toBe("truocDo"); // 23:00 ngày 25, cùng ngày UTC
  });

  it("mỗi thông báo hiện đúng một lần, giữ thứ tự, không có nhóm rỗng", () => {
    const ds = [tin("ket_qua_cong_bo", 0.1), tin("moi_vao_clb", 1), tin("khac", 30), tin("nhac_han_48h", 2), tin("su_kien_moi", 40)];
    const g = chiaNhom(ds, BAY_GIO);
    expect(g.map((x) => [x.nhom, x.muc.map((m) => m.id)])).toEqual([
      ["quanTrong", [ds[1].id, ds[3].id]],
      ["homNay", [ds[0].id]],
      ["truocDo", [ds[2].id, ds[4].id]],
    ]);
    expect(chiaNhom([], BAY_GIO)).toEqual([]);
  });
});

describe("PM3: câu đầu đậm, câu sau thường", () => {
  const TEN = "HK1. 2026 $& $1";
  it.each([["vi", viTin], ["en", en]])("%s: mọi loại giữ đủ chữ, tên học kỳ có dấu chấm không làm vỡ câu", (_l, m) => {
    for (const k of [...LOAI_BIET, "khac"]) {
      const mau = (m.thongBao.loai as Record<string, string>)[k];
      const cau = (hocKy: string) => mau.replaceAll("{hocKy}", () => hocKy).replaceAll("{lan}", "2");
      const c = tachCau(cau, TEN);
      expect([c.dau, c.sau].filter(Boolean).join(" "), k).toBe(cau(TEN));
      expect(c.dau, k).toMatch(/[.!?]$/);
      expect(c.dau.includes("{hocKy}") || c.dau.includes("\u0001"), k).toBe(false);
      if (mau.includes("{hocKy}")) expect((c.dau + c.sau).includes(TEN), k).toBe(true);
    }
  });
});

describe("PM3: màn hình trống không có hộp", () => {
  const css = readFileSync(join(__dirname, "../src/app/ui.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

  it("không nền, không viền; có tên, một câu và việc tiếp theo", () => {
    expect(/\.empty-state\s*\{([^}]*)\}/.exec(css)![1]).not.toMatch(/background|border/);
    expect(renderToStaticMarkup(h(EmptyState, { tieuDe: "A", moTa: "B", hanhDong: "C" })))
      .toBe('<section class="empty-state"><h2 class="empty-title">A</h2><p class="muted">B</p><div class="empty-action">C</div></section>');
  });

  it("kiểu của hộp thông báo nằm ở tầng ngoài cùng (không lọt vào trong một luật khác)", () => {
    for (const chon of [".page-head.tb-dau", ".tb-nhom {", ".menu-hang"]) {
      const truocDo = css.slice(0, css.indexOf(chon));
      expect(truocDo.split("{").length, chon).toBe(truocDo.split("}").length);
    }
  });
});

describe("PM3: đăng nhập bằng mã", () => {
  let goc: ReturnType<typeof createRoot> | null = null;
  afterEach(() => { act(() => goc?.unmount()); goc = null; document.body.innerHTML = ""; may.gui.mockReset(); may.kiem.mockReset(); });
  const dung = () => {
    const d = document.body.appendChild(document.createElement("div"));
    goc = createRoot(d);
    act(() => goc!.render(h(NextIntlClientProvider, { locale: "vi", timeZone: "Asia/Ho_Chi_Minh", messages: { ...viTin, [KIA]: en } as never, children: h(SignInForm, { next: "/", siteKey: null, loi: null, coMicrosoft: false }) })));
    return d;
  };
  const o = (d: HTMLElement, id: string) => d.querySelector<HTMLInputElement>(`#${id}`);
  const go = (e: HTMLInputElement, chu: string) => act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(e, chu);
    e.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const gui = (e: Element) => act(async () => { e.closest("form")!.requestSubmit(); });

  it("lỗi từ máy chủ không xoá email đã gõ", async () => {
    may.gui.mockResolvedValue({ ok: false, data: null, errors: [{ code: "loi_chung", params: {} }] });
    const d = dung();
    go(o(d, "email")!, "a@truong.edu.vn");
    await gui(o(d, "email")!);
    expect(may.gui).toHaveBeenCalledTimes(1);
    expect(o(d, "email")!.value).toBe("a@truong.edu.vn");
  });

  it("chờ mã thì chỉ còn bước nhập mã; quay lại thì email còn nguyên, được chọn, lỗi mã cũ không theo sang", async () => {
    may.gui.mockImplementation(async () => ({ ok: true, data: { email: "a@truong.edu.vn" }, errors: [] }));
    may.kiem.mockResolvedValue({ ok: false, data: null, errors: [{ code: "loi_chung", params: {} }] });
    const d = dung();
    expect(d.querySelector(".nut-google")).not.toBeNull();
    go(o(d, "email")!, "a@truong.edu.vn");
    await gui(o(d, "email")!);
    expect([d.querySelector(".nut-google"), d.querySelector(".auth-or"), o(d, "email")]).toEqual([null, null, null]);
    expect(document.activeElement).toBe(o(d, "code"));
    go(o(d, "code")!, "000000");
    await gui(o(d, "code")!);
    expect(o(d, "code")!.getAttribute("aria-invalid")).toBe("true");
    const doi = [...d.querySelectorAll("button")].find((b) => b.textContent!.includes(viTin.auth.doiEmail))!;
    expect(doi.type).toBe("button");
    await act(async () => { doi.click(); });
    expect(d.querySelector(".nut-google")).not.toBeNull();
    expect(o(d, "email")!.value).toBe("a@truong.edu.vn");
    expect(document.activeElement).toBe(o(d, "email"));
    await gui(o(d, "email")!);
    expect(o(d, "code")!.getAttribute("aria-invalid")).toBeNull();
  });
});
