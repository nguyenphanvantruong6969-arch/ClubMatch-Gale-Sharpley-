import { describe, expect, it } from "vitest";
import { HSTS, dungCsp, ganVaoYeuCau, nguonPostHog, taoNonce } from "@/lib/bao_mat/csp";

const NONCE = "AAAAAAAAAAAAAAAAAAAAAA==";

function chiThi(csp: string): Map<string, string[]> {
  return new Map(csp.split(";").map((p) => p.trim().split(/\s+/)).map(([k, ...v]) => [k, v]));
}

describe("BM6 CSP", () => {
  it("nonce mới mỗi lần, 16 byte base64", () => {
    const a = taoNonce();
    expect(a).toMatch(/^[A-Za-z0-9+/]{22}==$/);
    expect(taoNonce()).not.toBe(a);
  });

  it("script chỉ theo nonce + strict-dynamic, không unsafe-inline / unsafe-eval ở bản build", () => {
    const m = chiThi(dungCsp({ nonce: NONCE }));
    expect(m.get("script-src")).toEqual(["'self'", `'nonce-${NONCE}'`, "'strict-dynamic'"]);
    expect(m.get("object-src")).toEqual(["'none'"]);
    expect(m.get("frame-ancestors")).toEqual(["'none'"]);
    expect(m.get("base-uri")).toEqual(["'none'"]);
    expect(dungCsp({ nonce: NONCE })).not.toContain("unsafe-eval");
    expect(dungCsp({ nonce: NONCE, dev: true })).toContain("'unsafe-eval'");
  });

  it("cho đúng các nguồn đang dùng: Turnstile, PostHog, Vercel Blob", () => {
    const m = chiThi(dungCsp({ nonce: NONCE, posthogHost: "https://us.i.posthog.com/" }));
    expect(m.get("frame-src")).toEqual(["https://challenges.cloudflare.com"]);
    expect(m.get("connect-src")).toEqual([
      "'self'", "https://challenges.cloudflare.com", "https://vercel.com",
      "https://us.i.posthog.com", "https://us-assets.i.posthog.com",
    ]);
    expect(m.get("img-src")).toContain("blob:");
    expect(m.get("media-src")).toContain("blob:");
  });

  it("máy chủ PostHog sai dạng thì bỏ qua (không mở connect-src lung tung)", () => {
    expect(nguonPostHog("http://evil.example")).toEqual([]);
    expect(nguonPostHog("https://a.b/x")).toEqual([]);
    expect(nguonPostHog("https://ph.truong.vn")).toEqual(["https://ph.truong.vn"]);
    expect(nguonPostHog(undefined)).toEqual([]);
  });

  it("nonce lạ thì ném lỗi (không thể chèn chỉ thị)", () => {
    expect(() => dungCsp({ nonce: "x'; script-src *" })).toThrow();
  });

  it("HSTS 2 năm, cả tên miền con", () => {
    expect(HSTS).toBe("max-age=63072000; includeSubDomains");
  });
});

describe("BM6 ganVaoYeuCau", () => {
  it("giữ các header next-intl đã đè và thêm CSP + nonce", () => {
    const res = { status: 200, headers: new Headers({ "x-middleware-override-headers": "host,x-next-intl-locale" }) };
    ganVaoYeuCau(res, new Headers({ host: "a" }), { "content-security-policy": "c", "x-nonce": "n" });
    expect(res.headers.get("x-middleware-override-headers")).toBe("host,x-next-intl-locale,content-security-policy,x-nonce");
    expect(res.headers.get("x-middleware-request-x-nonce")).toBe("n");
  });

  it("chưa ai đè: chép mọi header của yêu cầu gốc", () => {
    const res = { status: 200, headers: new Headers() };
    ganVaoYeuCau(res, new Headers({ host: "a", cookie: "k=v" }), { "x-nonce": "n" });
    expect(res.headers.get("x-middleware-override-headers")).toBe("cookie,host,x-nonce");
    expect(res.headers.get("x-middleware-request-cookie")).toBe("k=v");
  });

  it("chuyển hướng thì không đụng", () => {
    const res = { status: 307, headers: new Headers() };
    ganVaoYeuCau(res, new Headers({ host: "a" }), { "x-nonce": "n" });
    expect(res.headers.get("x-middleware-override-headers")).toBeNull();
  });
});
