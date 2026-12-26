// AV1: đọc phiên khi dựng trang gọi thẳng dịch vụ, chỉ gửi cookie đăng nhập và không ghi cookie nào.
import { afterEach, describe, expect, it, vi } from "vitest";

const kho = [{ name: "__Secure-neon-auth.session_token", value: "t" }, { name: "khac", value: "x" }];
const ghi = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ getAll: () => kho, set: ghi }) }));
vi.mock("@/lib/auth/neon", () => ({ neonAuthEnv: () => ({ baseUrl: "https://a.test/auth", secret: "x".repeat(32) }) }));

const { phienHienTai, dsPhien } = await import("@/lib/auth/phien_dich_vu");
const tra = (body: unknown, status = 200) => vi.fn<(u: string, o: RequestInit) => Promise<Response>>(async () => new Response(JSON.stringify(body), { status, headers: { "Set-Cookie": "a=1" } }));
afterEach(() => vi.unstubAllGlobals());

describe("đọc phiên", () => {
  it("phiên hiện tại và danh sách", async () => {
    const f = tra({ session: { id: "s1" } });
    vi.stubGlobal("fetch", f);
    expect(await phienHienTai()).toEqual({ id: "s1" });
    const [u, o] = f.mock.calls[0];
    expect(u).toBe("https://a.test/auth/get-session?disableCookieCache=true&disableRefresh=true");
    expect((o.headers as Record<string, string>).Cookie).toBe("__Secure-neon-auth.session_token=t");
    expect(o.redirect).toBe("error");
    vi.stubGlobal("fetch", tra([{ id: "s1" }]));
    expect(await dsPhien()).toEqual([{ id: "s1" }]);
    expect(ghi).not.toHaveBeenCalled();
  });
  it("lỗi của dịch vụ cho null", async () => {
    vi.stubGlobal("fetch", tra({ code: "SESSION_NOT_FRESH" }, 403));
    expect(await dsPhien()).toBeNull();
    expect(await phienHienTai()).toBeNull();
  });
});
