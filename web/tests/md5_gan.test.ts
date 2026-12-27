import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { lienKetGoogle } from "../src/lib/ma_ca_nhan/gan";

const A = { baseUrl: "https://auth.example/neondb/auth/", cookie: "__Secure-neon-auth.session_token=abc", origin: "https://clubmatch.example", callbackURL: "https://clubmatch.example/api/auth/callback?next=%2Fs%2Fo1" };
const tra = (status: number, body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status }));

describe("MD5 gắn Google", () => {
  it("gọi POST /link-social bằng cookie phiên của chính người dùng, trả URL Google", async () => {
    const f = tra(200, { url: "https://accounts.google.com/o/oauth2/v2/auth?x=1", redirect: false });
    expect(await lienKetGoogle({ ...A, fetcher: f as never })).toEqual({ url: "https://accounts.google.com/o/oauth2/v2/auth?x=1" });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://auth.example/neondb/auth/link-social");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Cookie).toBe(A.cookie);
    expect((init.headers as Record<string, string>).Origin).toBe(A.origin);
    expect(JSON.parse(String(init.body))).toEqual({ provider: "google", callbackURL: A.callbackURL, errorCallbackURL: A.callbackURL, disableRedirect: true });
  });
  it("Neon Auth chưa có đường này -> khong_ho_tro; lỗi khác hoặc URL lạ -> loi_chung", async () => {
    expect(await lienKetGoogle({ ...A, fetcher: tra(404, {}) as never })).toEqual({ loi: "khong_ho_tro" });
    expect(await lienKetGoogle({ ...A, fetcher: tra(400, { code: "EMAIL_MISMATCH" }) as never })).toEqual({ loi: "loi_chung" });
    expect(await lienKetGoogle({ ...A, fetcher: tra(200, { url: "javascript:alert(1)" }) as never })).toEqual({ loi: "loi_chung" });
    expect(await lienKetGoogle({ ...A, fetcher: vi.fn(async () => { throw new Error("mạng"); }) as never })).toEqual({ loi: "loi_chung" });
  });
  it("gợi ý chỉ hiện khi vừa vào bằng mã, có ở cả cổng học sinh và giáo viên; không đụng mật khẩu (mã vẫn dùng được)", () => {
    expect(readFileSync("src/components/vao/GoiYGan.tsx", "utf8")).toContain('if (buoc !== "xong" && buoc !== "1") return null');
    for (const p of ["src/app/[locale]/s/[org]/layout.tsx", "src/app/[locale]/t/[org]/layout.tsx"]) {
      expect(readFileSync(p, "utf8")).toContain("<GoiYGan");
    }
    const g = readFileSync("src/lib/ma_ca_nhan/gan.ts", "utf8") + readFileSync("src/app/[locale]/vao/gan_actions.ts", "utf8");
    expect(g).not.toMatch(/change-password|set-password|neon_auth\.account/);
    expect(readFileSync("src/app/[locale]/vao/actions.ts", "utf8")).toContain("if (kq.data.lan_dau_ma) store.set(COOKIE_GOI_Y_GAN");
  });
});
