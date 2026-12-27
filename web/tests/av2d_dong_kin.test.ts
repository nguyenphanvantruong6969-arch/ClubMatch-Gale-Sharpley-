// @vitest-environment jsdom
// AV2 (ASVS 14.3.1, 16.5.3): trang đang mở tự che khi phiên hết hạn dù mất kết nối; cổng đồng ý không cho qua khi đọc dữ liệu hỏng.
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { phienConLai } from "@/lib/auth/trang_thai_phien";
import CanhPhien from "@/components/CanhPhien";

vi.mock("server-only", () => ({}));
vi.mock("@neon/auth/next/server", () => ({ createNeonAuth: () => null }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("AV2: phiên hết hạn khi trang đang mở", () => {
  const PHUT = 60_000;
  let tra: () => Promise<Response>;
  let soLan = 0;
  let go: () => void;
  const dap = (o: object) => async () => new Response(JSON.stringify(o));
  const an = () => document.documentElement.style.visibility === "hidden";
  const troi = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
  beforeEach(() => {
    vi.useFakeTimers();
    soLan = 0;
    vi.stubGlobal("fetch", () => { soLan++; return tra(); });
    vi.stubGlobal("BroadcastChannel", undefined);
    const goc = createRoot(document.body.appendChild(document.createElement("div")));
    act(() => goc.render(createElement(CanhPhien)));
    go = () => act(() => goc.unmount());
  });
  afterEach(() => { go(); vi.useRealTimers(); vi.unstubAllGlobals(); document.documentElement.style.visibility = ""; });

  it("mất kết nối lúc hết hạn: che đúng giờ, có mạng lại mà phiên còn thì hiện ra", async () => {
    tra = dap({ phien: "con", conMs: 10 * PHUT });
    await troi(PHUT); // lần hỏi đầu
    expect(soLan).toBe(1);
    tra = async () => { throw new Error("mạng"); };
    await troi(9 * PHUT);
    expect(an()).toBe(false);
    await troi(PHUT);
    expect(an()).toBe(true);
    tra = dap({ phien: "con", conMs: 60 * PHUT });
    await act(async () => { window.dispatchEvent(new Event("online")); });
    expect(an()).toBe(false);
  });

  it("phiên đã được gia hạn thì không che lâu và không hỏi dồn dập, kể cả khi máy chủ báo còn 0 giây", async () => {
    tra = dap({ phien: "con", conMs: 0 });
    await troi(11 * PHUT);
    expect(an()).toBe(false);
    expect(soLan).toBeLessThanOrEqual(22);
  });

  it("đóng trang rồi thì không còn hẹn giờ nào chạy", async () => {
    tra = dap({ phien: "con", conMs: PHUT });
    await troi(PHUT);
    go();
    go = () => {};
    await troi(60 * PHUT);
    expect([soLan, an()]).toEqual([1, false]);
  });

  it("máy chủ chỉ trả thời gian còn lại, không trả phiên; không đọc được thì null", async () => {
    const env = { NEON_AUTH_BASE_URL: "https://a.neon.tech/neondb/auth", NEON_AUTH_COOKIE_SECRET: "x".repeat(40) };
    const ck = [{ name: "__Secure-neon-auth.session_token", value: "t" }];
    const goi = (b: unknown, status = 200) => (async () => new Response(JSON.stringify(b), { status })) as unknown as typeof fetch;
    const mai = new Date(Date.now() + 5 * PHUT).toISOString();
    expect(await phienConLai(ck, env, goi({ session: { expiresAt: mai } }))).toBe(5 * PHUT);
    for (const f of [goi(null), goi({ session: {} }), goi({}, 500), (async () => { throw new Error("mạng"); }) as unknown as typeof fetch]) {
      expect(await phienConLai(ck, env, f)).toBeNull();
    }
    expect(await phienConLai(ck, {}, goi({ session: { expiresAt: mai } }))).toBeNull();
  });
});

describe("AV2: cổng đồng ý đóng kín khi lỗi (ASVS 16.5.3)", () => {
  const goi = async (doc: unknown) => {
    vi.resetModules();
    vi.doMock("@/i18n/navigation", () => ({ redirect: (x: { href: string }) => { throw new Error(`CHUYEN ${x.href}`); } }));
    vi.doMock("@/lib/passkey/toi_xac_nhan", () => ({ toiTrangXacNhan: async () => { throw new Error("CHUYEN /confirm"); } }));
    vi.doMock("@/lib/auth/phien", () => ({ layPhien: async () => ({ uid: "u", rest: { select: async () => doc, rpc: async () => ({ ok: true, data: false, errors: [] }) } }) }));
    const { chanChuaDongY } = await import("@/lib/dong_y/chan");
    return chanChuaDongY("vi").then(() => "qua", (e: Error) => e.message);
  };
  const hong = (code: string) => ({ ok: false, data: null, errors: [{ code, params: {} }] });

  it("đọc hỏng thì dừng; hết phiên thì để trang đưa về đăng nhập; chưa đồng ý thì sang trang đồng ý", async () => {
    for (const c of ["khong_ket_noi", "loi_chung", "khong_du_quyen"]) expect(await goi(hong(c)), c).toBe("dong_y_khong_doc_duoc");
    expect(await goi(hong("khong_dang_nhap"))).toBe("qua");
    expect(await goi({ ok: true, data: [], errors: [] })).toBe("CHUYEN /consent");
  });
});
