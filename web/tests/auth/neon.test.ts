import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";

// C2: Neon Auth wiring. No network: Neon Auth and `fetch` are faked.
const jar = new Map<string, string>();
const neonAuth = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { name: n, value: jar.get(n)! } : undefined),
    getAll: () => [...jar].map(([name, value]) => ({ name, value })),
  }),
}));
vi.mock("@neon/auth/next/server", () => ({ createNeonAuth: () => ({}) }));
vi.mock("@/lib/auth/neon", async (orig) => ({ ...(await orig<typeof import("../../src/lib/auth/neon")>()), neonAuth: () => neonAuth() }));

import { COOKIE_PHIEN, neonAuthEnv } from "../../src/lib/auth/neon";
import { emailTrongToken, idNguoiDung } from "../../src/lib/auth/phien";
import { layJwt } from "../../src/lib/auth/token";
import { refreshSession } from "../../src/lib/auth/proxy";
import { GET as callback } from "../../src/app/api/auth/callback/route";

const SECRET = "x".repeat(32);
const UID = "3f8e2a1c-9b4d-4e6f-8a2b-1c3d5e7f9a0b";
const jwt = (claims: object) => `eyJhbGciOiJFZERTQSJ9.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.c2ln`;

beforeEach(() => {
  jar.clear();
  neonAuth.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("neonAuthEnv", () => {
  it("needs an https base URL and a 32+ character cookie secret", () => {
    expect(neonAuthEnv({ NEON_AUTH_BASE_URL: "https://ep.neonauth.tech/neondb/auth/", NEON_AUTH_COOKIE_SECRET: SECRET })).toEqual({
      baseUrl: "https://ep.neonauth.tech/neondb/auth",
      secret: SECRET,
    });
    expect(neonAuthEnv({ NEON_AUTH_BASE_URL: "http://ep/auth", NEON_AUTH_COOKIE_SECRET: SECRET })).toBeNull();
    expect(neonAuthEnv({ NEON_AUTH_BASE_URL: "https://ep/auth", NEON_AUTH_COOKIE_SECRET: "short" })).toBeNull();
    expect(neonAuthEnv({})).toBeNull();
  });
});

describe("token claims", () => {
  it("reads sub (uuid only) and email", () => {
    expect(idNguoiDung(jwt({ sub: UID, email: "a@b.vn" }))).toBe(UID);
    expect(emailTrongToken(jwt({ sub: UID, email: "a@b.vn" }))).toBe("a@b.vn");
    expect(idNguoiDung(jwt({ sub: "admin" }))).toBeNull();
    expect(idNguoiDung("not-a-jwt")).toBeNull();
    expect(emailTrongToken(jwt({ sub: UID }))).toBe("");
  });
});

describe("layJwt", () => {
  const configure = () => {
    vi.stubEnv("NEON_AUTH_BASE_URL", "https://ep.neonauth.tech/neondb/auth");
    vi.stubEnv("NEON_AUTH_COOKIE_SECRET", SECRET);
  };

  it("no session cookie or not configured: no network call, null", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    expect(await layJwt()).toBeNull();
    configure();
    expect(await layJwt()).toBeNull();
    expect(f).not.toHaveBeenCalled();
  });

  it("asks Neon Auth for a JWT with only the Neon cookies, and ignores what it tries to set", async () => {
    configure();
    jar.set(COOKIE_PHIEN, "s1").set("__Secure-neon-auth.local.session_data", "d1").set("other", "nope");
    const token = jwt({ sub: UID });
    const f = vi.fn(async () => new Response(JSON.stringify({ token }), { headers: { "Set-Cookie": "x=y" } }));
    vi.stubGlobal("fetch", f);
    expect(await layJwt()).toBe(token);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://ep.neonauth.tech/neondb/auth/token");
    const cookie = (init.headers as Record<string, string>).Cookie;
    expect(cookie).toContain(`${COOKIE_PHIEN}=s1`);
    expect(cookie).not.toContain("other");
    expect(init.cache).toBe("no-store");
  });

  it("rejected session, odd body or network failure: null, never throws", async () => {
    configure();
    jar.set(COOKIE_PHIEN, "s1");
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 401 }));
    expect(await layJwt()).toBeNull();
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ token: "<script>" })));
    expect(await layJwt()).toBeNull();
    vi.stubGlobal("fetch", async () => {
      throw new Error("down");
    });
    expect(await layJwt()).toBeNull();
  });
});

const req = (url: string, cookie?: string) => new NextRequest(url, { headers: cookie ? { cookie } : {} });
const fakeAuth = (mw: (r: NextRequest) => Promise<NextResponse> | NextResponse, session: unknown = null) => ({
  middleware: vi.fn(() => mw),
  getSession: vi.fn(async () => ({ data: session ? { session, user: {} } : null, error: null })),
});

describe("refreshSession (proxy)", () => {
  it("copies refreshed cookies onto the page response and never redirects", async () => {
    const mw = async () => {
      const r = NextResponse.redirect("https://site/__khong-phien");
      r.headers.append("Set-Cookie", "__Secure-neon-auth.local.session_data=; Max-Age=0");
      return r;
    };
    neonAuth.mockReturnValue(fakeAuth(mw));
    const page = NextResponse.next();
    const out = await refreshSession(req("https://site/vi", `${COOKIE_PHIEN}=s1`), page);
    expect(out).toBe(page);
    expect(out.headers.get("location")).toBeNull();
    expect(out.headers.getSetCookie()).toEqual(["__Secure-neon-auth.local.session_data=; Max-Age=0"]);
  });

  it("does nothing without a session cookie, when not configured, or when Neon Auth is down", async () => {
    const auth = fakeAuth(async () => NextResponse.next());
    neonAuth.mockReturnValue(auth);
    await refreshSession(req("https://site/vi"), NextResponse.next());
    expect(auth.middleware).not.toHaveBeenCalled();
    neonAuth.mockReturnValue(null);
    expect((await refreshSession(req("https://site/vi", `${COOKIE_PHIEN}=s1`), NextResponse.next())).headers.getSetCookie()).toEqual([]);
    neonAuth.mockReturnValue(fakeAuth(async () => {
      throw new Error("down");
    }));
    expect((await refreshSession(req("https://site/vi", `${COOKIE_PHIEN}=s1`), NextResponse.next())).status).toBe(200);
  });
});

describe("Google return route", () => {
  it("first visit: hands back Neon's verifier swap unchanged", async () => {
    const swap = NextResponse.redirect("https://site/api/auth/callback?next=%2Ft%2Fx");
    neonAuth.mockReturnValue(fakeAuth(async () => swap));
    expect(await callback(req("https://site/api/auth/callback?next=%2Ft%2Fx&neon_auth_session_verifier=v"))).toBe(swap);
  });

  it("second visit with a session goes to next; without one, back with auth_error", async () => {
    neonAuth.mockReturnValue(fakeAuth(async () => NextResponse.next(), { id: "s" }));
    expect((await callback(req("https://site/api/auth/callback?next=%2Ft%2Fx"))).headers.get("location")).toBe("https://site/t/x");
    neonAuth.mockReturnValue(fakeAuth(async () => NextResponse.next(), null));
    expect((await callback(req("https://site/api/auth/callback?next=%2Fsign-in"))).headers.get("location")).toBe(
      "https://site/sign-in?auth_error=1",
    );
    neonAuth.mockReturnValue(null);
    expect((await callback(req("https://site/api/auth/callback"))).headers.get("location")).toBe("https://site/?auth_error=1");
  });

  it("never follows an off-site next", async () => {
    neonAuth.mockReturnValue(fakeAuth(async () => NextResponse.next(), { id: "s" }));
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example"]) {
      const loc = (await callback(req(`https://site/api/auth/callback?next=${encodeURIComponent(bad)}`))).headers.get("location")!;
      expect(new URL(loc).origin).toBe("https://site");
    }
  });
});
