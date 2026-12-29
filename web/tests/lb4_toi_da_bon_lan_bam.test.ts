// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { act, createElement as h, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import msg from "../messages/vi.json";
import DangKyForm from "../src/components/dang_ky/DangKyForm";
import { dungLaiPhieu, type ClbDangKy } from "../src/lib/hoc_ky/phieu_dang_ky";
import { dem, docCanh, trangThaiCua } from "../scripts/kiem-lan-bam.mjs";

// LB4 (Truong, 2026-12-29): làm việc nào cũng tối đa 4 lần bấm nút. Các trang dựng từ máy chủ do scripts/kiem-lan-bam.mjs đếm
// trong CI; ở đây là phiếu đăng ký (chạy trong trình duyệt) và chính bộ đếm.
const may = vi.hoisted(() => ({ luu: vi.fn() }));
vi.mock("@/app/[locale]/s/[org]/actions", () => ({ luuDangKy: may.luu }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {} }) }));
vi.mock("@/i18n/navigation", () => ({ Link: (p: { children: ReactNode; href: string }) => h("a", { href: p.href }, p.children) }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let goc: ReturnType<typeof createRoot>;
let hop: HTMLElement;
const dung = (n: number) => {
  const ngay = Array.from({ length: n }, (_, i) => ({ id: `d${i}`, label: `Buổi ${i + 1}` }));
  const clb: ClbDangKy[] = ngay.flatMap((d) => ["a", "b"].map((x) => ({ id: `${d.id}${x}`, day_id: d.id, name: `${x} ${d.label}`, description: "", type: "LIMITED" as const })));
  hop = document.body.appendChild(document.createElement("div"));
  goc = createRoot(hop);
  const form = h(DangKyForm, { termId: "k", ngay, clb, ban: dungLaiPhieu(ngay, [], []), trangThaiDau: "none", choDau: {}, hanDong: null, bayDau: 0 });
  act(() => goc.render(h(NextIntlClientProvider, { locale: "vi", messages: msg as never, timeZone: "UTC", children: form })));
};
const nutChinh = () => hop.querySelector<HTMLButtonElement>(".action-bar .btn-primary")!;
const bam = (b: HTMLElement) => act(async () => { b.click(); });
const chon = (i: number) => bam(hop.querySelectorAll<HTMLElement>("button.tile")[i]);

beforeEach(() => { vi.useFakeTimers(); may.luu.mockReset().mockResolvedValue({ ok: true, data: {}, errors: [] }); });
afterEach(() => { act(() => goc?.unmount()); document.body.innerHTML = ""; vi.useRealTimers(); });

describe("LB4: phiếu đăng ký", () => {
  it.each([1, 2, 3, 5, 6])("%i buổi: từ trang đầu tới lúc nộp xong tối đa 4 lần bấm nút, và nộp đủ mọi buổi", async (n) => {
    dung(n);
    for (let i = 0; i < n; i++) await chon(2 * i);
    let lan = 0;
    while (!may.luu.mock.calls.some((c) => c[2] === true)) {
      await bam(nutChinh());
      expect(++lan).toBeLessThanOrEqual(4);
    }
    const [, phieu] = may.luu.mock.calls.find((c) => c[2] === true)!;
    expect(phieu.map((x: { day_id: string; clubs: string[] }) => [x.day_id, x.clubs])).toEqual(Array.from({ length: n }, (_, i) => [`d${i}`, [`d${i}a`]]));
  });
  it("còn buổi chưa chọn thì đứng lại, gọi đúng tên các buổi còn thiếu và đưa mắt tới buổi đầu tiên trong số đó", async () => {
    dung(3);
    await chon(0);
    expect(hop.querySelector("#can-chon")!.textContent).toContain("Buổi 2, Buổi 3");
    await bam(nutChinh());
    expect(document.activeElement!.id).toBe("buoi-d1");
    expect(hop.querySelectorAll("button.tile")).toHaveLength(6);
  });
  it("Sửa buổi này đưa về đúng buổi đó; ô huy chương của các buổi không trùng mã", async () => {
    dung(2);
    await chon(0); await chon(2);
    await bam(nutChinh());
    const id = [...hop.querySelectorAll("select")].map((x) => x.id);
    expect(id.length).toBeGreaterThan(1);
    expect(new Set(id).size).toBe(id.length);
    await bam(nutChinh());
    await bam([...hop.querySelectorAll<HTMLElement>(".reg-review .link-btn")][1]);
    expect(document.activeElement!.id).toBe("buoi-d1");
  });
});

describe("LB4: bộ đếm lần bấm", () => {
  const HK = "/a/O/hoc-ky/*";
  it("hàng gấp đang đóng, ô chọn tệp và câu hỏi xác nhận đều tính; hàng mở sẵn thì không", () => {
    const viec = (x: string) => docCanh(`<main>${x}</main>`, "/a/O").viec.map((v) => v.bam);
    expect(viec("<form><button>Lưu</button></form>")).toEqual([1]);
    expect(viec("<details><summary>Mở</summary><form><button>Lưu</button></form></details>")).toEqual([2]);
    expect(viec("<details open><summary>Mở</summary><form><button>Lưu</button></form></details>")).toEqual([1]);
    expect(viec('<details><summary>Mở</summary><form><input type="file"><button>Nhập</button></form></details>')).toEqual([3]);
    expect(viec('<button type="button" aria-expanded="false">Xoá</button>')).toEqual([2]);
  });
  it("đường dẫn thật về đúng tên trang, mã thì bỏ", () => {
    expect(trangThaiCua("/a/thpt-mau/hoc-ky/00000000-0000-4000-8000-000000000002/khieu-nai", "/a/O")).toBe(`${HK}/khieu-nai`);
    expect(trangThaiCua("?ngay=2026-12-01", `${HK}/diem-danh/*`)).toBe(`${HK}/diem-danh/*?ngay`);
    expect(trangThaiCua("https://vi.du/a", "/a/O")).toBeNull();
  });
  it("lấy đường ngắn nhất, và báo trang không có lối vào", () => {
    const canh = new Map([
      ["/a/O", { di: [{ toi: "x", bam: 1 }, { toi: "y", bam: 1 }], viec: [] }],
      ["x", { di: [{ toi: "z", bam: 2 }], viec: [] }],
      ["y", { di: [{ toi: "z", bam: 1 }], viec: [] }],
      ["z", { di: [], viec: [{ ten: "Lưu", bam: 2 }] }],
      ["lac", { di: [], viec: [{ ten: "Lưu", bam: 1 }] }],
    ]);
    const r = dem(canh);
    expect(r.viec.map((v) => [v.trang, v.bam])).toEqual([["z", 4]]);
    expect(r.lac).toEqual(["lac"]);
  });
});

describe("LB4: ô đi cùng nhãn trong hàng biểu mẫu (trang Điểm danh của quản trị)", () => {
  it("ô chọn và ô ngày trong .cap-o có cùng khung như ô đứng thẳng trong .form-row", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    const luat = [...css.matchAll(/^\s*([^{}\n]*\.form-row[^{}\n]*)\{([^}]*)\}/gm)].filter((m) => m[2].includes("border: 1px solid var(--border-control)"));
    expect(luat).toHaveLength(1);
    const o = new DOMParser().parseFromString('<form class="form-row"><select></select><input type="date"><span class="cap-o"><select></select><input type="date"></span></form>', "text/html");
    expect(o.querySelectorAll(luat[0][1].trim())).toHaveLength(4);
  });
});
