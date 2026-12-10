import { beforeEach, describe, expect, it, vi } from "vitest";
import messages from "../../messages/vi.json";

const createClient = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));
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
  beforeEach(() => createClient.mockReset());

  it("returns auth.not_configured (with a message) when Supabase is not configured", async () => {
    createClient.mockResolvedValue(null);
    const r = await signOut();
    expect(r).toEqual({ ok: false, data: null, errors: [{ code: "auth.not_configured" }] });
    expect(msg(r.errors[0]!.code)).toBeTruthy();
  });

  it("returns auth.failed when Supabase refuses to sign out (never swallowed)", async () => {
    createClient.mockResolvedValue({ auth: { signOut: async () => ({ error: { message: "boom" } }) } });
    const r = await signOut(null);
    expect(r.ok).toBe(false);
    expect(r.errors[0]!.code).toBe("auth.failed");
    expect(msg("auth.failed")).toBeTruthy();
  });

  it("redirects home only after a successful sign-out", async () => {
    const out = vi.fn(async () => ({ error: null }));
    createClient.mockResolvedValue({ auth: { signOut: out } });
    await expect(signOut()).rejects.toThrow("REDIRECT:/");
    expect(out).toHaveBeenCalledOnce();
  });
});
