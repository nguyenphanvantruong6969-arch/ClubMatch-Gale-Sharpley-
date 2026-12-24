// @vitest-environment jsdom
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { NextIntlClientProvider } from "next-intl";
import { act, createElement as h, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "../messages/en.json";
import vi_ from "../messages/vi.json";
import BaoDangXuLy from "../src/components/BaoDangXuLy";
import DongCho from "../src/components/ui/DongCho";
import NutGui from "../src/components/ui/NutGui";

// PX32: việc có thể quá 10 giây thì nói đang làm gì và đã chạy bao lâu (DESIGN.md mục 8, luật L3).
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const GOC = join(__dirname, "..");
const doc = (p: string) => readFileSync(join(GOC, p), "utf8");
const boc = (el: ReactNode) => h(NextIntlClientProvider, { locale: "vi", messages: vi_ as never, timeZone: "UTC", children: el });

describe("PX32: DongCho", () => {
  let goc: ReturnType<typeof createRoot> | null = null;
  beforeEach(() => { vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "performance"] }); });
  afterEach(() => { act(() => goc?.unmount()); document.body.innerHTML = ""; vi.useRealTimers(); });
  const dung = (el: ReactNode) => { const d = document.body.appendChild(document.createElement("div")); goc = createRoot(d); act(() => goc!.render(boc(el))); return d; };
  const qua = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
  const gio = (d: Element) => d.querySelector(".dong-cho-gio")?.textContent?.trim() ?? null;

  it("lúc nghỉ chỉ có ghi chú; không có ghi chú thì không vẽ gì", () => {
    expect(renderToStaticMarkup(boc(h(DongCho, { viec: "Đang xếp." }, "Tối đa một phút.")))).toBe('<span class="dong-cho"><span class="muted">Tối đa một phút.</span></span>');
    expect(renderToStaticMarkup(boc(h(DongCho, { viec: "Đang xếp." })))).toBe("");
  });

  it("đang chạy: nói tên việc ngay, thời gian hiện từ giây thứ 3 và là giờ thật; ghi chú vẫn giữ chỗ", () => {
    const d = dung(h(DongCho, { viec: "Đang xếp.", dang: true }, "Tối đa một phút."));
    expect(d.querySelector(".dong-cho-chu")!.textContent).toBe("Đang xếp.");
    expect(d.querySelector(".muted")!.getAttribute("data-an")).toBe("true");
    qua(2500);
    expect(gio(d)).toBeNull();
    qua(10_000);
    expect(gio(d)).toBe("Đã chạy 12 giây.");
    qua(52_500);
    expect(gio(d)).toBe("Đã chạy 1 phút 5 giây.");
  });

  it("nằm cạnh nút gửi: tự chạy theo biểu mẫu, trình đọc màn hình nghe tên việc một lần, xong thì về ghi chú", async () => {
    let xong!: () => void;
    const goi = () => new Promise<void>((r) => { xong = r; });
    const d = dung([h("form", { key: 1, action: goi }, h(NutGui, null, "Xếp thử"), h(DongCho, { viec: "Đang xếp." }, "Ghi chú")), h(BaoDangXuLy, { key: 2 })]);
    const bao = () => d.querySelector('[role="status"]')!.textContent;
    await act(async () => { d.querySelector("button")!.click(); });
    expect(d.querySelector(".dong-cho-chu")).not.toBeNull();
    expect(bao()).toBe("Đang xếp.");
    qua(5000);
    expect(bao()).toBe("Đang xếp."); // không đọc lại từng giây
    expect(d.querySelector(".dong-cho-gio")!.getAttribute("aria-hidden")).toBe("true");
    await act(async () => { xong(); });
    expect(d.querySelector(".dong-cho-chu")).toBeNull();
    expect(bao()).toBe("");
  });
});

describe("PX32: chỗ nào chờ lâu cũng có dòng báo", () => {
  function* tep(d: string): Generator<string> {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) yield* tep(p);
      else if (f === "page.tsx") yield p;
    }
  }
  it("trang nào xin máy chủ tới 60 giây thì dùng DongCho", () => {
    const loi = [...tep(join(GOC, "src/app"))].filter((p) => { const s = readFileSync(p, "utf8"); return /maxDuration\s*=/.test(s) && !/<DongCho /.test(s); });
    expect(loi.map((p) => relative(GOC, p))).toEqual([]);
  });
  it("thử một thay đổi và nhập danh sách cũng vậy", () => {
    for (const p of ["src/components/phan_bo/ThuThayDoi.tsx", "src/components/thanh_vien/NhapDanhSach.tsx"]) expect(doc(p), p).toContain("<DongCho ");
  });
  it("không có phần trăm và không có tên bước, vì máy chủ không báo tiến độ", () => {
    for (const m of [vi_, en] as { hocKy: { phanBo: { dangXep: string } }; a11y: Record<string, string> }[]) {
      expect([m.hocKy.phanBo.dangXep, m.a11y.daChay, m.a11y.daChayPhut].join(" ")).not.toMatch(/%|bước|step/i);
    }
    expect(doc("src/components/ui/DongCho.tsx")).not.toMatch(/<progress|role="progressbar"/);
  });
});

describe("PX32: kéo thả", () => {
  it("nhấc dòng và nhường chỗ nằm trong prefers-reduced-motion: no-preference", () => {
    const css = doc("src/app/globals.css");
    const i = css.indexOf(".rank-row[data-dragging] { scale: 1.02; }");
    expect(i).toBeGreaterThan(0);
    expect(css.slice(css.lastIndexOf("@media", i), i)).toContain("no-preference");
  });
  it("vẫn còn nút Lên / Xuống cho bàn phím", () => {
    const s = doc("src/components/dang_ky/DangKyForm.tsx");
    expect(s).toContain('t("xep.len", { ten: ten(id) })');
    expect(s).toContain('t("xep.xuong", { ten: ten(id) })');
  });
});
