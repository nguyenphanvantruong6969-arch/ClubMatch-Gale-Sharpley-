// @vitest-environment jsdom
// PK1 lô 3: thao tác trên trang của quản trị và ô nhập mã đăng ký, với câu chữ thật. Dữ liệu MÔ PHỎNG.
import { act, createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KIA } from "@/i18n/giu_cho";
import en from "../messages/en.json";
import viMsg from "../messages/vi.json";

const goi = vi.hoisted(() => ({ cap: vi.fn(), muc: vi.fn(), nhap: vi.fn(), batDau: vi.fn(), hoanTat: vi.fn(), hop: vi.fn(), taiLai: vi.fn() }));
vi.mock("@/app/[locale]/a/[org]/passkey/actions", () => ({ capMaDangKyAction: goi.cap, doiMucAction: goi.muc }));
vi.mock("@/app/[locale]/confirm/actions", () => ({ nhapMaDangKyAction: goi.nhap, themKhoaDauBatDauAction: goi.batDau, themKhoaDauHoanTatAction: goi.hoanTat }));
vi.mock("@simplewebauthn/browser", () => ({ startRegistration: goi.hop }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: goi.taiLai }) }));
vi.mock("@/i18n/navigation", () => ({ Link: (p: { href: string; children: string }) => createElement("a", { href: p.href }, p.children) }));
const { default: PasskeyTruong } = await import("@/components/passkey/PasskeyTruong");
const { default: KhoaDau } = await import("@/components/passkey/KhoaDau");

const ok = (data: unknown = null) => ({ ok: true, data, errors: [] });
const sai = (code: string) => ({ ok: false, data: null, errors: [{ code, params: {} }] });
const t = viMsg.passkey;
let goc: Root;
let hop: HTMLElement;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  Object.values(goi).forEach((f) => f.mockReset());
  hop = document.body.appendChild(document.createElement("div"));
  goc = createRoot(hop);
});
afterEach(() => { act(() => goc.unmount()); hop.remove(); });

const ve = (e: ReactElement) => act(async () => goc.render(
  // eslint-disable-next-line react/no-children-prop -- tệp .ts
  createElement(NextIntlClientProvider, { locale: "vi", timeZone: "Asia/Ho_Chi_Minh", messages: { ...viMsg, [KIA]: en } as never, children: e }),
));
const nut = (chu: string, trong: ParentNode = hop) => [...trong.querySelectorAll("button")].find((b) => b.textContent?.includes(chu));
const bam = async (chu: string, trong?: ParentNode) => { const n = nut(chu, trong); expect(n, chu).toBeTruthy(); await act(async () => n!.click()); };
const go = (o: HTMLInputElement, v: string) => act(async () => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(o, v);
  o.dispatchEvent(new Event("input", { bubbles: true }));
});
const hang = (ten: string) => [...hop.querySelectorAll("li")].find((l) => l.textContent?.includes(ten))!;

const NGUOI = [
  { id: "a", ten: "An", email: "an@x.vn", quanTri: true, toi: true, soKhoa: 2, maDen: null },
  { id: "b", ten: "Bình", email: "b@x.vn", quanTri: true, toi: false, soKhoa: 1, maDen: null },
  { id: "c", ten: "Chi", email: "c@x.vn", quanTri: false, toi: false, soKhoa: 0, maDen: null },
];
const MA = "7K9Q-X2MD-4TRB-W0HN";

describe("trang của quản trị", () => {
  const trang = () => ve(createElement(PasskeyTruong, { orgId: "o", muc: "tat" as const, nguoi: NGUOI }));

  it("cấp mã: hiện mã ở đúng hàng tới khi báo đã đưa; hàng của chính mình không có nút", async () => {
    goi.cap.mockResolvedValue(ok(MA));
    await trang();
    expect(hang("an@x.vn").querySelector("button")).toBeNull();
    await bam(t.truong.capMa, hang("Chi"));
    expect(goi.cap).toHaveBeenCalledWith("o", "c", false);
    expect(hang("Chi").textContent).toContain(MA);
    expect(hang("Bình").textContent).not.toContain(MA);
    await bam(t.truong.maDaDua);
    expect(hop.textContent).not.toContain(MA);
  });

  it("đặt lại phải qua câu hỏi lại; giữ nguyên thì không gọi gì", async () => {
    goi.cap.mockResolvedValue(ok(MA));
    await trang();
    await bam(t.truong.datLai, hang("Bình"));
    expect(goi.cap).not.toHaveBeenCalled();
    await bam(t.thoi);
    expect(nut(t.truong.datLaiChac)).toBeUndefined();
    await bam(t.truong.datLai, hang("Bình"));
    await bam(t.truong.datLaiChac);
    expect(goi.cap).toHaveBeenCalledWith("o", "b", true);
    expect(hang("Bình").textContent).toContain(MA);
  });

  it("đổi mức: nói trước bao nhiêu người chưa có passkey; bị từ chối thì có câu lỗi và lối đi tiếp", async () => {
    goi.muc.mockResolvedValueOnce(sai("pk_can_du_phong")).mockResolvedValueOnce(ok());
    await trang();
    await act(async () => hop.querySelector<HTMLInputElement>('input[value="can_bo"]')!.click());
    expect(hop.textContent).toContain(t.truong.thieu.replace("{n}", "1"));
    await bam(t.truong.luu);
    expect(goi.muc).toHaveBeenCalledWith("o", "can_bo");
    expect(hop.querySelector('[role="alert"]')?.textContent).toContain(t.loi.pk_can_du_phong);
    expect(hop.querySelector('[role="alert"] a')?.getAttribute("href")).toBe("/passkeys");
    await bam(t.truong.luu);
    expect(hop.querySelector('[role="alert"]')).toBeNull();
    expect(hop.textContent).toContain(t.truong.daLuu.can_bo);
  });
});

describe("tài khoản chưa có passkey ở trường đã bật", () => {
  it("mã sai thì ở lại bước một; mã đúng thì sang thêm passkey; mã hết hạn giữa chừng thì quay lại", async () => {
    goi.nhap.mockResolvedValueOnce(sai("pk_ma_dang_ky_sai")).mockResolvedValueOnce(ok());
    goi.batDau.mockResolvedValue(ok({ challenge: "x" }));
    goi.hop.mockResolvedValue({ id: "k" });
    goi.hoanTat.mockResolvedValue(sai("pk_can_ma_dang_ky"));
    await ve(createElement(KhoaDau, { ve: "/a/x", daNhapMa: false }));
    await go(hop.querySelector("input")!, MA);
    await bam(t.trang.tiepTuc);
    expect(hop.querySelector('[role="alert"]')?.textContent).toContain(t.loi.pk_ma_dang_ky_sai);
    await bam(t.trang.tiepTuc);
    expect(goi.nhap).toHaveBeenLastCalledWith(MA);
    expect(nut(t.them)).toBeTruthy();
    await go(hop.querySelector("input")!, "Điện thoại");
    await bam(t.them);
    expect(goi.hoanTat).toHaveBeenCalledWith({ id: "k" }, "Điện thoại");
    expect(nut(t.trang.tiepTuc)).toBeTruthy();
  });
});

describe("PK1: không ai rời trang mà tưởng đã lưu", () => {
  const trang = (o: { duPhong?: boolean } = {}) => ve(createElement(PasskeyTruong, { orgId: "o", muc: "tat" as const, nguoi: NGUOI, ...o }));
  const chon = (v: string) => act(async () => (hop.querySelector(`input[value="${v}"]`) as HTMLInputElement).click());
  const roi = () => { const e = new Event("beforeunload", { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; };
  const chuaLuu = () => hop.textContent!.includes(t.truong.chuaLuu.replace("{muc}", t.truong.muc.quan_tri));

  it("luôn nói cài đặt đang lưu; chọn mà chưa lưu thì báo và chặn rời trang; lưu xong thì hết", async () => {
    goi.muc.mockResolvedValue(ok());
    await trang();
    expect(hop.textContent).toContain(t.truong.hienTai.tat);
    expect(roi()).toBe(false);
    await chon("quan_tri");
    expect(chuaLuu()).toBe(true);
    expect(roi()).toBe(true);
    await bam(t.truong.luu);
    expect(hop.textContent).toContain(t.truong.hienTai.quan_tri);
    expect(hop.textContent).toContain(t.truong.daLuu.quan_tri);
    expect(chuaLuu()).toBe(false);
    expect(roi()).toBe(false);
  });

  it("lưu bị từ chối thì vẫn là chưa lưu", async () => {
    goi.muc.mockResolvedValue(sai("pk_can_du_phong"));
    await trang({ duPhong: false });
    await chon("quan_tri");
    expect(hop.textContent).toContain(t.truong.conThieu);
    await bam(t.truong.luu);
    expect(hop.textContent).toContain(t.truong.hienTai.tat);
    expect(chuaLuu()).toBe(true);
  });

  it("bấm liên kết khi chưa lưu thì hỏi lại", async () => {
    const hoi = vi.spyOn(window, "confirm").mockReturnValue(false);
    await trang();
    const a = hop.appendChild(Object.assign(document.createElement("a"), { href: "/a/x" }));
    await chon("quan_tri");
    const e = new MouseEvent("click", { bubbles: true, cancelable: true });
    a.dispatchEvent(e);
    expect(hoi).toHaveBeenCalledWith(t.truong.roiTrang);
    expect(e.defaultPrevented).toBe(true);
    hoi.mockRestore();
  });
});
