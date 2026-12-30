// @vitest-environment jsdom
import { act, createElement as h, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import msg from "../messages/vi.json";

// LG11 (Truong, 2026-12-30): bớt lần bấm và lần tải lại trong các luồng chính, không thêm chữ nào.
const may = vi.hoisted(() => ({ goi: [] as [string, string, unknown][], moi: [{ id: "00000000-0000-4000-8000-0000000000aa" }] as object[], hong: 0, verify: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ redirect: (u: string) => { throw new Error(`CHUYEN ${u}`); }, useRouter: () => ({ refresh() {} }) }));
vi.mock("@/lib/auth/vua_dang_nhap", () => ({ chanPhienCu: async () => null }));
vi.mock("@/lib/auth/phien", () => {
  const ghi = (ten: string) => async (bang: string, q: unknown) => {
    may.goi.push([ten, bang, q]);
    const hong = may.hong > 0 && may.goi.filter((x) => x[0] === ten).length === may.hong;
    return hong ? { ok: false, data: null, errors: [{ code: "loi_chung", params: {} }] } : { ok: true, data: ten === "select" ? may.moi : ten === "rpc" ? { so_em: 3 } : [{}], errors: [] };
  };
  return { layPhien: async () => ({ uid: "u", token: "t", rest: Object.fromEntries(["select", "rpc", "insert", "insertKhongDoc", "patch", "delete"].map((k) => [k, ghi(k)])) }) };
});
vi.mock("@/app/[locale]/sign-in/actions", () => ({
  requestOtp: async () => ({ ok: true, data: { email: "a@b.vn" } }), verifyOtp: may.verify, signInWithGoogle: vi.fn(), signInWithMicrosoft: vi.fn(),
}));
vi.mock("@/i18n/navigation", () => ({ Link: (p: { children: ReactNode }) => h("a", null, p.children) }));
import { duyetAction } from "../src/app/[locale]/a/[org]/thanh-vien/actions";
import { ganGiaoVien, taoHocKy, themClb } from "../src/app/[locale]/a/[org]/hoc-ky/actions";
import { luuDiemDanhAction } from "../src/app/[locale]/t/[org]/diem-danh/actions";
import { ChonHet, ChonLoai, ChonThu, NutDaChon } from "../src/components/bieu_mau/DienNhanh";
import ONgay from "../src/components/bieu_mau/ONgay";
import SignInForm from "../src/components/SignInForm";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const form = (o: Record<string, string | string[]>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ locale: "vi", org: "thu", term: id(2), orgId: id(1), ...o })) for (const x of [v].flat()) f.append(k, x);
  return f;
};
const toi = async (a: (f: FormData) => Promise<unknown>, f: FormData) => decodeURIComponent(await a(f).then(() => "", (e: Error) => e.message.replace("CHUYEN ", "")));

let goc: ReturnType<typeof createRoot> | null = null;
let hop: HTMLElement;
const dung = (n: ReactNode) => {
  hop = document.body.appendChild(document.createElement("div"));
  goc = createRoot(hop);
  act(() => goc!.render(h(NextIntlClientProvider, { locale: "vi", messages: msg as never, timeZone: "UTC", children: n })));
};
/** Đặt giá trị như người dùng: React chỉ thấy khi gọi bộ đặt gốc của trình duyệt. */
const go = (el: HTMLInputElement | HTMLSelectElement, v: string) => act(async () => {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")!.set!.call(el, v);
  el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
});

beforeEach(() => { may.goi = []; may.hong = 0; may.verify.mockReset().mockResolvedValue({ ok: false, errors: [{ code: "auth.failed" }] }); });
afterEach(() => { act(() => goc?.unmount()); goc = null; document.body.innerHTML = ""; vi.useRealTimers(); vi.restoreAllMocks(); });

describe("LG11: duyệt nhiều người một lần", () => {
  it("một lần gửi cho mọi người đã đánh dấu; mã lạ bị bỏ, mã trùng chỉ tính một lần", async () => {
    expect(await toi(duyetAction, form({ id: [id(5), id(6), id(6), "x) or (1=1"] }))).toContain("ok=tvDaDuyet");
    expect(may.goi).toEqual([["patch", "membership", `id=in.(${id(5)},${id(6)})&org_id=eq.${id(1)}&status=eq.pending`]]);
  });
  it("danh sách dài thì chia đợt; một đợt hỏng thì dừng và báo lỗi", async () => {
    const ids = Array.from({ length: 250 }, (_, i) => id(i + 10));
    await toi(duyetAction, form({ id: ids }));
    expect(may.goi).toHaveLength(3);
    may.goi = []; may.hong = 2;
    expect(await toi(duyetAction, form({ id: ids }))).toContain("loi=loi_chung");
    expect(may.goi).toHaveLength(2);
  });
  it("chưa đánh dấu ai thì không gọi máy chủ", async () => {
    expect(await toi(duyetAction, form({}))).toContain("loi=khong_tim_thay");
    expect(may.goi).toHaveLength(0);
  });
  it("ô ở tiêu đề đánh dấu và bỏ dấu cả danh sách; nút không gửi khi chưa có dấu nào", async () => {
    const gui = vi.fn((e: Event) => e.preventDefault());
    dung(h("div", null, h(ChonHet, { form: "f", nhan: "x" }), ...[1, 2].map((n) => h("input", { key: n, type: "checkbox", name: "id", value: id(n), form: "f" })),
      h("form", { id: "f" }, h(NutDaChon, { form: "f", children: "Duyệt" }))));
    document.querySelector("form")!.addEventListener("submit", gui);
    const [het, a, b] = [...hop.querySelectorAll<HTMLInputElement>("input")];
    const nut = hop.querySelector("button")!;
    act(() => nut.click());
    expect(gui).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(a);
    act(() => het.click());
    expect([a.checked, b.checked]).toEqual([true, true]);
    act(() => nut.click());
    expect(gui).toHaveBeenCalledOnce();
    act(() => het.click());
    expect([a.checked, b.checked]).toEqual([false, false]);
  });
});

describe("LG11: thiết lập học kỳ liền một mạch", () => {
  it("tạo học kỳ xong vào thẳng học kỳ đó; đọc lại hỏng thì về danh sách như cũ", async () => {
    expect(await toi(taoHocKy, form({ ten: "HK 1" }))).toMatch(/^\/a\/thu\/hoc-ky\/00000000-0000-4000-8000-0000000000aa\?ok=ketQuaTao/);
    may.moi = [];
    expect(await toi(taoHocKy, form({ ten: "HK 1" }))).toMatch(/^\/a\/thu\/hoc-ky\?ok=ketQuaTao/);
  });
  it("thêm câu lạc bộ, gán giáo viên xong thì về đúng chỗ vừa làm và nhớ buổi, loại; lỗi thì về đầu trang", async () => {
    const f = { ten: "Cờ vua", buoi: id(11), loai: "LIMITED", cho: "20" };
    const u = await toi(themClb, form(f));
    expect(u).toMatch(/#them-clb$/);
    expect(u).toContain(`"buoi":"${id(11)}","loai":"LIMITED"`);
    expect(await toi(ganGiaoVien, form({ clb: id(5), gv: id(6) }))).toMatch(new RegExp(`#clb-${id(5)}$`));
    expect(await toi(themClb, form({ ...f, cho: "" }))).not.toContain("#");
  });
  it("chọn thứ thì điền tên buổi, nhưng không ghi đè tên tự gõ; loại có giới hạn thì số chỗ là bắt buộc", async () => {
    dung(h("form", null,
      h(ChonThu, { id: "w", o: "t", children: [h("option", { key: 0, value: "" }), h("option", { key: 1, value: "1" }, "Thứ Hai"), h("option", { key: 2, value: "2" }, "Thứ Ba")] }), h("input", { id: "t" }),
      h(ChonLoai, { id: "l", o: "c", children: [h("option", { key: 1, value: "FREE" }), h("option", { key: 2, value: "LIMITED" })] }), h("input", { id: "c" })));
    const [w, l] = [...hop.querySelectorAll("select")];
    const [t, c] = [...hop.querySelectorAll("input")];
    await go(w, "1");
    expect(t.value).toBe("Thứ Hai");
    await go(w, "2");
    expect(t.value).toBe("Thứ Ba");
    await go(t, "Buổi sáng");
    await go(w, "1");
    expect(t.value).toBe("Buổi sáng");
    await go(l, "LIMITED");
    expect(c.required).toBe(true);
    await go(l, "FREE");
    expect(c.required).toBe(false);
  });
});

describe("LG11: điểm danh", () => {
  it("lưu buổi cũ thì ở lại buổi đó; lưu buổi hôm nay thì địa chỉ gọn như trước", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-10T18:30:00Z"), toFake: ["Date"] }); // 01:30 ngày 11 ở Việt Nam
    const f = (ngay: string) => form({ club: id(3), ve: "t", ngay, [`tt_${id(9)}`]: "co_mat" });
    expect(await toi(luuDiemDanhAction, f("2026-12-03"))).toContain("&ngay=2026-12-03");
    expect(await toi(luuDiemDanhAction, f("2026-12-11"))).not.toContain("ngay=");
  });
  it("chọn ngày trên lịch thì mở luôn; đang gõ bàn phím thì chưa", async () => {
    const gui = vi.spyOn(HTMLFormElement.prototype, "requestSubmit").mockImplementation(() => {});
    dung(h("form", null, h(ONgay, { name: "ngay", max: "2026-12-31", tuGui: true })));
    const o = hop.querySelector("input")!;
    act(() => { o.dispatchEvent(new KeyboardEvent("keydown", { key: "2", bubbles: true })); });
    await go(o, "2026-12-02");
    expect(gui).not.toHaveBeenCalled();
    act(() => { o.dispatchEvent(new Event("pointerdown", { bubbles: true })); });
    await go(o, "2026-12-03");
    expect(gui).toHaveBeenCalledOnce();
  });
});

describe("LG11: mã đăng nhập qua email", () => {
  it("đủ sáu số thì gửi một lần, nút vẫn còn; thiếu số thì không gửi", async () => {
    dung(h(SignInForm, { next: "", siteKey: null, loi: null, coMicrosoft: false }));
    await go(hop.querySelector<HTMLInputElement>("#email")!, "a@b.vn");
    await act(async () => { hop.querySelector<HTMLInputElement>("#email")!.form!.requestSubmit(); });
    const ma = () => hop.querySelector<HTMLInputElement>("#code")!;
    await go(ma(), "12345");
    expect(may.verify).not.toHaveBeenCalled();
    await go(ma(), "123 456");
    expect(may.verify).toHaveBeenCalledOnce();
    expect(may.verify.mock.calls[0][1].get("code")).toBe("123 456");
    expect(hop.querySelector(".btn-primary")).not.toBeNull();
  });
});
