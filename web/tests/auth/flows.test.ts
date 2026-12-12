import { describe, expect, it, vi } from "vitest";
import { googleFlow, requestOtpFlow, verifyOtpFlow, type AuthApi, type Deps } from "../../src/lib/auth/flows";
import { normalizeCode, normalizeEmail } from "../../src/lib/auth/validate";
import messages from "../../messages/vi.json";

function deps(over: Partial<AuthApi> = {}, captcha = true): Deps & { auth: AuthApi & Record<string, ReturnType<typeof vi.fn>> } {
  const auth = {
    sendOtp: vi.fn(async () => ({ error: null })),
    verifyOtp: vi.fn(async () => ({ error: null })),
    googleUrl: vi.fn(async () => ({ data: { url: "https://accounts.google.com/x" }, error: null })),
    ...over,
  };
  return { auth: auth as never, verifyCaptcha: vi.fn(async () => captcha) };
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
    expect((await requestOtpFlow({ email: "a@b.vn", captchaToken: "t" }, { auth: null, verifyCaptcha: async () => true })).errors[0].code).toBe("auth.not_configured");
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

describe("googleFlow", () => {
  it("returns the provider url; no url or error fails", async () => {
    expect((await googleFlow("https://x/cb", deps())).ok).toBe(true);
    const none = deps({ googleUrl: async () => ({ data: { url: null }, error: null }) });
    expect((await googleFlow("https://x/cb", none)).errors[0].code).toBe("auth.failed");
    const notHttps = deps({ googleUrl: async () => ({ data: { url: "javascript:alert(1)" }, error: null }) });
    expect((await googleFlow("https://x/cb", notHttps)).errors[0].code).toBe("auth.failed");
    expect((await googleFlow("https://x/cb", { auth: null, verifyCaptcha: async () => true })).errors[0].code).toBe("auth.not_configured");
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
      await googleFlow("https://x", deps()),
      await googleFlow("https://x", { auth: null, verifyCaptcha: async () => true }),
    ];
    for (const r of results) {
      contract(r);
      for (const e of r.errors) expect(known(e.code), e.code).toBeTruthy();
    }
  });
});
