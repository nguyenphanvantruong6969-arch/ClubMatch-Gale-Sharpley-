// @vitest-environment jsdom
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import NutGui, { SU_KIEN_CHO } from "../src/components/ui/NutGui";

// PX30: mọi nút gửi có ba trạng thái (DESIGN.md mục 8, luật L2, L13).
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const GOC = join(__dirname, "..");
const doc = (p: string) => readFileSync(join(GOC, p), "utf8");
function* tep(d: string): Generator<string> {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) yield* tep(p);
    else if (f.endsWith(".tsx")) yield p;
  }
}

describe("PX30: không nút gửi nào thiếu trạng thái đang xử lý", () => {
  it("nút submit thường chỉ còn trong biểu mẫu GET (lọc, tìm)", () => {
    const loi: string[] = [];
    for (const p of tep(join(GOC, "src"))) {
      if (/ui\/(NutGui|Button)\.tsx$/.test(p)) continue;
      const s = readFileSync(p, "utf8");
      for (const m of s.matchAll(/<button(?=[^>]*type="submit")[^>]*>/g)) {
        if (/hidden aria-hidden="true"/.test(m[0])) continue; // nút khoá chặn phím Enter, không hiện
        const form = s.slice(s.lastIndexOf("<form", m.index), m.index);
        if (!/^<form method="get"/.test(form)) loi.push(`${relative(GOC, p)}: ${m[0]}`);
      }
    }
    expect(loi).toEqual([]);
  });
});

describe("PX30: NutGui", () => {
  let goc: ReturnType<typeof createRoot> | null = null;
  afterEach(() => { act(() => goc?.unmount()); document.body.innerHTML = ""; });
  const dung = (el: React.ReactNode) => { const d = document.body.appendChild(document.createElement("div")); goc = createRoot(d); act(() => goc!.render(el)); return d; };

  it("lúc nghỉ là một nút gửi thường, không thêm phần tử nào", () => {
    expect(renderToStaticMarkup(h(NutGui, { className: "btn" }, "Lưu"))).toBe('<button class="btn" type="submit">Lưu</button>');
  });

  it("đang gửi: chỉ nút vừa bấm có vòng quay, cả hai nút không gửi thêm, chữ giữ nguyên, xong thì trở lại", async () => {
    let xong!: () => void;
    const goi = vi.fn(() => new Promise<void>((r) => { xong = r; }));
    const nghe: boolean[] = [];
    const bat = (e: Event) => nghe.push((e as CustomEvent<boolean>).detail);
    document.addEventListener(SU_KIEN_CHO, bat);
    const d = dung(h("form", { action: goi }, h(NutGui, { name: "x", value: "1" }, "Chấp nhận"), h(NutGui, { name: "x", value: "0" }, "Từ chối")));
    const [a, b] = [...d.querySelectorAll("button")];
    await act(async () => { a.click(); });
    expect(goi).toHaveBeenCalledTimes(1);
    expect([a.getAttribute("aria-busy"), b.getAttribute("aria-busy")]).toEqual(["true", null]);
    expect([a, b].map((x) => x.getAttribute("aria-disabled"))).toEqual(["true", "true"]);
    expect(a.disabled).toBe(false); // giữ focus bàn phím
    expect(a.querySelectorAll(".nut-cho")).toHaveLength(1);
    expect(b.querySelectorAll(".nut-cho")).toHaveLength(0);
    expect(a.textContent).toBe("Chấp nhận");
    await act(async () => { a.click(); b.click(); });
    expect(goi).toHaveBeenCalledTimes(1);
    await act(async () => { xong(); });
    expect(a.outerHTML).not.toMatch(/aria-busy|aria-disabled|nut-cho/);
    expect(nghe).toEqual([true, false]);
    document.removeEventListener(SU_KIEN_CHO, bat);
  });

  it("biểu mẫu còn thiếu thì không gửi và không hiện vòng quay", async () => {
    const goi = vi.fn();
    const d = dung(h("form", { action: goi }, h("input", { name: "ten", required: true }), h(NutGui, null, "Lưu")));
    await act(async () => { d.querySelector("button")!.click(); });
    expect(goi).not.toHaveBeenCalled();
    expect(d.querySelector(".nut-cho")).toBeNull();
  });
});

describe("PX30: kiểu của ba trạng thái", () => {
  const ui = doc("src/app/ui.css").replace(/\/\*[\s\S]*?\*\//g, "");
  it("nút tắt dùng một cặp xám chung, không dùng opacity", () => {
    expect(ui).toMatch(/:disabled, \[aria-disabled="true"\]\):not\(\[aria-busy="true"\]\) \{ background-color: var\(--surface-3\); color: var\(--text-2\)/);
    for (const p of ["src/app/ui.css", "src/app/globals.css"]) expect(doc(p)).not.toMatch(/(?:btn)[^{}]*(?:disabled)[^{}]*\{[^}]*opacity/);
  });
  it("vòng quay chỉ quay khi cho phép chuyển động, và không chiếm chỗ trong nút", () => {
    const cho = ui.slice(ui.lastIndexOf("@media (prefers-reduced-motion: no-preference)"));
    expect(cho).toMatch(/nut-quay 800ms/);
    expect(ui.replace(cho, "")).not.toMatch(/nut-quay/);
    expect(/\.nut-cho \{([^}]*)\}/.exec(ui)?.[1]).toMatch(/position: absolute/);
  });
});

describe("PX30: phiếu đăng ký báo ngay trên nút", () => {
  it("lời báo đã nộp và lỗi nằm trong thanh nút", () => {
    const f = doc("src/components/dang_ky/DangKyForm.tsx");
    const thanh = f.slice(f.indexOf('<div className="action-bar">'));
    expect(thanh).toMatch(/role="status">\{vuaNop[^}]*t\("daNop"\)/);
    expect(thanh).toMatch(/role="alert">\{buoc\.kieu === "xem" && loiNop\.map/);
  });
});
