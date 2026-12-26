import { describe, expect, it, vi } from "vitest";
import { socialFlow, requestOtpFlow, verifyOtpFlow, type AuthApi, type Deps } from "../../src/lib/auth/flows";
import { normalizeCode, normalizeEmail } from "../../src/lib/auth/validate";
import type { NhaCungCap } from "../../src/lib/auth/nha_cung_cap";
import messages from "../../messages/vi.json";

function deps(over: Partial<AuthApi> = {}, captcha = true): Deps & { nhaBat: NhaCungCap[] } & { auth: AuthApi & Record<string, ReturnType<typeof vi.fn>> } {
  const auth = {
    sendOtp: vi.fn(async () => ({ error: null })),
    verifyOtp: vi.fn(async () => ({ error: null })),
    socialUrl: vi.fn(async () => ({ data: { url: "https://accounts.google.com/x" }, error: null })),
    ...over,
  };
  return { auth: auth as never, verifyCaptcha: vi.fn(async () => captcha), nhaBat: ["google" as const] };
}

/** Every result must follow the contract {ok, data, errors:[{code, params?}]}. */
function contract(r: { ok: boolean; data: unknown; errors: Array<{ code: string }> }) {
  expect(typeof r.ok).toBe("boolean");
  expect(Array.isArray(r.errors)).toBe(true);
  if (r.ok) expect(r.errors).toEqual([]);
  else {
    expect(r.data).toBeNull();
    expect(r.errors.length).toBeGreaterThan(0);
  }
}
const known = (code: string) => {
  const [a, b] = code.split(".");
  return (messages.errors as Record<string, Record<string, string>>)[a]?.[b];
};

describe("validation", () => {
  it("normalizes email and 6-digit code", () => {
    expect(normalizeEmail("  A@B.vn ")).toBe("a@b.vn");
    for (const bad of ["", "a", "a@b", "a b@c.vn", 5, null, "a@b.c"]) expect(normalizeEmail(bad)).toBeNull();
    expect(normalizeCode("123 456")).toBe("123456");
    for (const bad of ["12345", "1234567", "12345a", "", null]) expect(normalizeCode(bad)).toBeNull();
  });
});

describe("requestOtpFlow", () => {
  it("sends the code only after the captcha passes", async () => {
    const d = deps();
    const r = await requestOtpFlow({ email: "Hs@truong.vn", captchaToken: "t" }, d);
    expect(r).toEqual({ ok: true, data: { email: "hs@truong.vn" }, errors: [] });
    expect(d.auth.sendOtp).toHaveBeenCalledOnce();
  });
  it("captcha failure never reaches Neon Auth", async () => {
    const d = deps({}, false);
    const r = await requestOtpFlow({ email: "hs@truong.vn", captchaToken: "t" }, d);
    expect(r.errors[0].code).toBe("auth.captcha_failed");
    expect(d.auth.sendOtp).not.toHaveBeenCalled();
  });
  it("invalid email, not configured, rate limit, other error", async () => {
    expect((await requestOtpFlow({ email: "x", captchaToken: "t" }, deps())).errors[0].code).toBe("auth.invalid_email");
    expect((await requestOtpFlow({ email: "a@b.vn", captchaToken: "t" }, { ...deps(), auth: null })).errors[0].code).toBe("auth.not_configured");
    const limited = deps({ sendOtp: async () => ({ error: { status: 429, code: "over_request_rate_limit" } }) });
    expect((await requestOtpFlow({ email: "a@b.vn", captchaToken: "t" }, limited)).errors[0].code).toBe("auth.rate_limited");
    const broken = deps({ sendOtp: async () => ({ error: { status: 500 } }) });
    expect((await requestOtpFlow({ email: "a@b.vn", captchaToken: "t" }, broken)).errors[0].code).toBe("auth.failed");
  });
});

describe("verifyOtpFlow", () => {
  it("passes a clean 6-digit code to Neon Auth", async () => {
    const d = deps();
    const r = await verifyOtpFlow({ email: "a@b.vn", code: "123 456" }, d);
    expect(r.ok).toBe(true);
    expect(d.auth.verifyOtp).toHaveBeenCalledWith("a@b.vn", "123456");
  });
  it("maps wrong, expired, malformed", async () => {
    const wrong = deps({ verifyOtp: async () => ({ error: { status: 400, code: "validation_failed", message: "Invalid OTP" } }) });
    expect((await verifyOtpFlow({ email: "a@b.vn", code: "111111" }, wrong)).errors[0].code).toBe("auth.code_wrong");
    const old = deps({ verifyOtp: async () => ({ error: { status: 400, code: "validation_failed", message: "OTP expired" } }) });
    expect((await verifyOtpFlow({ email: "a@b.vn", code: "111111" }, old)).errors[0].code).toBe("auth.code_expired");
    const d = deps();
    expect((await verifyOtpFlow({ email: "a@b.vn", code: "12" }, d)).errors[0].code).toBe("auth.invalid_code");
    expect(d.auth.verifyOtp).not.toHaveBeenCalled();
  });
  it("too many tries is a rate limit; a server outage is not blamed on the code", async () => {
    const many = deps({ verifyOtp: async () => ({ error: { status: 403, code: "feature_not_supported", message: "Too many attempts" } }) });
    expect((await verifyOtpFlow({ email: "a@b.vn", code: "111111" }, many)).errors[0].code).toBe("auth.rate_limited");
    const down = deps({ verifyOtp: async () => ({ error: { status: 502, code: "NETWORK_UNREACHABLE", message: "fetch failed" } }) });
    expect((await verifyOtpFlow({ email: "a@b.vn", code: "111111" }, down)).errors[0].code).toBe("auth.failed");
  });
});

describe("socialFlow", () => {
  it("returns the provider url; no url or error fails", async () => {
    expect((await socialFlow("google", "https://x/cb", deps())).ok).toBe(true);
    const none = deps({ socialUrl: async () => ({ data: { url: null }, error: null }) });
    expect((await socialFlow("google", "https://x/cb", none)).errors[0].code).toBe("auth.failed");
    const notHttps = deps({ socialUrl: async () => ({ data: { url: "javascript:alert(1)" }, error: null }) });
    expect((await socialFlow("google", "https://x/cb", notHttps)).errors[0].code).toBe("auth.failed");
    expect((await socialFlow("google", "https://x/cb", { ...deps(), auth: null })).errors[0].code).toBe("auth.not_configured");
  });
  it("chỉ gửi sang Neon Auth tên nhà cung cấp nằm trong danh sách cho phép VÀ đang bật", async () => {
    for (const la of ["microsoft", "github", "apple", "", "Google", "toString", null]) {
      const d = deps();
      expect((await socialFlow(la as never, "https://x/cb", d)).errors[0].code, String(la)).toBe("auth.failed");
      expect(d.auth.socialUrl).not.toHaveBeenCalled();
    }
    const bat = { ...deps(), nhaBat: ["google", "microsoft", "github"] as never };
    expect((await socialFlow("microsoft", "https://x/cb", bat)).ok).toBe(true);
    expect((await socialFlow("github" as never, "https://x/cb", bat)).ok).toBe(false);
  });
});

describe("contract and messages", () => {
  it("every result follows {ok, data, errors} and every code has a message", async () => {
    const results = [
      await requestOtpFlow({ email: "x", captchaToken: null }, deps()),
      await requestOtpFlow({ email: "a@b.vn", captchaToken: "t" }, deps({}, false)),
      await requestOtpFlow({ email: "a@b.vn", captchaToken: "t" }, deps()),
      await verifyOtpFlow({ email: "a@b.vn", code: "1" }, deps()),
      await verifyOtpFlow({ email: "a@b.vn", code: "123456" }, deps()),
      await socialFlow("google", "https://x", deps()),
      await socialFlow("google", "https://x", { ...deps(), auth: null }),
    ];
    for (const r of results) {
      contract(r);
      for (const e of r.errors) expect(known(e.code), e.code).toBeTruthy();
    }
  });
});
