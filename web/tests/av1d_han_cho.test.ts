import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { verifyTurnstile } from "../src/lib/auth/turnstile";
import { trangThaiPhien } from "../src/lib/auth/trang_thai_phien";

// Gói Neon Auth đòi `next/headers`; ở đây chỉ cần cấu hình.
vi.mock("../src/lib/auth/neon", () => ({
  COOKIE_PHIEN: "__Secure-neon-auth.session_token",
  neonAuthEnv: () => ({ baseUrl: "https://a.example", secret: "x".repeat(32) }),
}));

describe("AV1: lời gọi ra ngoài có thời gian chờ (ASVS 13.1.3)", () => {
  const thay: (AbortSignal | null | undefined)[] = [];
  const goi = (async (_u: unknown, o?: RequestInit) => {
    thay.push(o?.signal);
    return new Response(JSON.stringify({ success: true }));
  }) as typeof fetch;

  it("Turnstile và kiểm phiên truyền tín hiệu huỷ", async () => {
    await verifyTurnstile("t", { secret: "s", fetcher: goi });
    await trangThaiPhien([{ name: "__Secure-neon-auth.session_token", value: "x" }], { NEON_AUTH_BASE_URL: "https://a.example", NEON_AUTH_COOKIE_SECRET: "x".repeat(32) }, goi);
    expect(thay).toHaveLength(2);
    for (const s of thay) expect(s).toBeInstanceOf(AbortSignal);
  });

  it("đổi token và gọi hàm xuất Sổ nhập cũng đặt hạn", () => {
    for (const p of ["src/lib/auth/token.ts", "src/app/api/hoc-ky/[term]/so-nhap/route.ts"])
      expect(readFileSync(p, "utf8"), p).toContain("AbortSignal.timeout(HAN_CHO_MS.");
  });
});
