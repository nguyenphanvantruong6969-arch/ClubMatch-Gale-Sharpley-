import { beforeEach, describe, expect, it, vi } from "vitest";
import messages from "../../messages/vi.json";

const neonAuth = vi.fn();
vi.mock("@/lib/auth/neon", () => ({ neonAuth: () => neonAuth() }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT:${to}`);
  },
}));

import { signOut } from "../../src/app/[locale]/sign-out/actions";

const msg = (code: string) => {
  const [a, b] = code.split(".");
  return (messages.errors as Record<string, Record<string, string>>)[a]?.[b];
};

describe("signOut action keeps the {ok, data, errors} contract", () => {
  beforeEach(() => neonAuth.mockReset());

  it("returns auth.not_configured (with a message) when Neon Auth is not configured", async () => {
    neonAuth.mockReturnValue(null);
    const r = await signOut();
    expect(r).toEqual({ ok: false, data: null, errors: [{ code: "auth.not_configured" }] });
    expect(msg(r.errors[0]!.code)).toBeTruthy();
  });

  it("returns auth.failed when Neon Auth refuses to sign out (never swallowed)", async () => {
    neonAuth.mockReturnValue({ signOut: async () => ({ data: null, error: { status: 500, message: "boom" } }) });
    const r = await signOut(null);
    expect(r.ok).toBe(false);
    expect(r.errors[0]!.code).toBe("auth.failed");
    expect(msg("auth.failed")).toBeTruthy();
  });

  it("redirects home only after a successful sign-out", async () => {
    const out = vi.fn(async () => ({ error: null }));
    neonAuth.mockReturnValue({ signOut: out });
    await expect(signOut()).rejects.toThrow("REDIRECT:/");
    expect(out).toHaveBeenCalledOnce();
  });
});
