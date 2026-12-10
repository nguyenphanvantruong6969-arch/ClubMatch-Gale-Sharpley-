import { describe, expect, it, vi } from "vitest";
import { verifyTurnstile } from "../../src/lib/auth/turnstile";

const reply = (body: unknown, ok = true) => vi.fn(async () => ({ ok, json: async () => body }) as Response);

describe("verifyTurnstile (server-side)", () => {
  it("passes only when Cloudflare says success: true, sending secret + token", async () => {
    const f = reply({ success: true });
    expect(await verifyTurnstile("tok", { secret: "s", remoteIp: "1.2.3.4", fetcher: f as never })).toBe(true);
    const [url, init] = f.mock.calls[0] as unknown as [string, { body: URLSearchParams }];
    expect(url).toContain("challenges.cloudflare.com/turnstile/v0/siteverify");
    expect(init.body.get("secret")).toBe("s");
    expect(init.body.get("response")).toBe("tok");
    expect(init.body.get("remoteip")).toBe("1.2.3.4");
  });
  it("fails closed: no token, no secret, bad reply, HTTP error, network error", async () => {
    expect(await verifyTurnstile("", { secret: "s", fetcher: reply({ success: true }) as never })).toBe(false);
    expect(await verifyTurnstile(null, { secret: "s", fetcher: reply({ success: true }) as never })).toBe(false);
    expect(await verifyTurnstile("t", { secret: "", fetcher: reply({ success: true }) as never })).toBe(false);
    expect(await verifyTurnstile("t", { secret: "s", fetcher: reply({ success: false }) as never })).toBe(false);
    expect(await verifyTurnstile("t", { secret: "s", fetcher: reply({}) as never })).toBe(false);
    expect(await verifyTurnstile("t", { secret: "s", fetcher: reply({ success: true }, false) as never })).toBe(false);
    expect(await verifyTurnstile("t", { secret: "s", fetcher: vi.fn(async () => { throw new Error("net"); }) as never })).toBe(false);
    expect(await verifyTurnstile("x".repeat(3000), { secret: "s", fetcher: reply({ success: true }) as never })).toBe(false);
  });
});
