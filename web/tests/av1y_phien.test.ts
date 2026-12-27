import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/neon", () => ({ COOKIE_PHIEN: "__Secure-neon-auth.session_token", neonAuthEnv: () => ({ baseUrl: "https://a.test/auth", secret: "x".repeat(32) }) }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
import { dongPhienCu, tokenDatMoi } from "../src/lib/auth/dong_phien_cu";

const goiGia = () => vi.fn<typeof fetch>(async () => new Response("{}"));

describe("AV1: đăng nhập lại thì đóng phiên cũ (ASVS 7.2.4)", () => {
  it("gọi đăng xuất ở dịch vụ bằng đúng cookie của phiên cũ", async () => {
    const goi = goiGia();
    await dongPhienCu("cu.ky", "moi.ky", goi);
    const [u, i] = goi.mock.calls[0];
    expect(u).toBe("https://a.test/auth/sign-out");
    expect((i?.headers as Record<string, string>).Cookie).toBe("__Secure-neon-auth.session_token=cu.ky");
  });
  it("không chắc có phiên mới khác phiên cũ thì không gọi; dịch vụ lỗi không làm hỏng đăng nhập", async () => {
    const goi = goiGia();
    for (const [cu, moi] of [[null, "m"], ["c", null], ["c", "c"]] as const) await dongPhienCu(cu, moi, goi);
    expect(goi).not.toHaveBeenCalled();
    await expect(dongPhienCu("c", "m", vi.fn<typeof fetch>(async () => { throw new Error("mạng"); }))).resolves.toBeUndefined();
  });
  it("đọc token mới từ Set-Cookie", () => {
    const h = new Headers();
    h.append("set-cookie", "khac=1; Path=/");
    h.append("set-cookie", "__Secure-neon-auth.session_token=ab.c%3D; Path=/; HttpOnly");
    expect(tokenDatMoi(h)).toBe("ab.c=");
    expect(tokenDatMoi(new Headers())).toBeNull();
  });
  it("ba đường đăng nhập đều đóng phiên cũ; đăng xuất báo các thẻ khác che nội dung (ASVS 14.3.1)", () => {
    for (const p of ["src/app/[locale]/sign-in/actions.ts", "src/app/[locale]/vao/actions.ts", "src/app/api/auth/callback/route.ts"]) {
      expect(readFileSync(p, "utf8"), p).toContain("await dongPhienCu(");
    }
    expect(readFileSync("src/components/SignOutForm.tsx", "utf8")).toContain("new BroadcastChannel(KENH_PHIEN)");
    expect(readFileSync("src/components/CanhPhien.tsx", "utf8")).toContain("kenh.onmessage");
  });
});
