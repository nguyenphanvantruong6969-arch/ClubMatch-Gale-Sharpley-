import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "..", "..", "src");
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(n) ? [p] : [];
  });
}
const ALL = files(SRC).map((p) => ({ p: p.slice(SRC.length + 1), s: readFileSync(p, "utf8") }));
const SERVER_ONLY = ["lib/db/admin", "lib/auth/session", "lib/auth/guard", "lib/auth/token", "lib/auth/neon-api", "lib/media/kho", "lib/phan_tich/loi_may_chu"];
// Read by the proxy too, so it cannot be `server-only`; it must still never reach a client component.
const SERVER_SIDE = [...SERVER_ONLY, "lib/auth/neon"];

describe("server/client boundary", () => {
  it("RLS-bypassing code is `server-only` and the only file that reads the database URL", () => {
    const admin = ALL.find((f) => f.p === join("lib", "db", "admin.ts"))!;
    expect(admin.s).toContain('import "server-only"');
    expect(admin.s).toContain("set local role service_role");
    const readers = ALL.filter((f) => /DATABASE_URL|SERVICE_ROLE_KEY/.test(f.s)).map((f) => f.p);
    expect(readers).toEqual([join("lib", "db", "admin.ts")]);
  });
  it("no client component imports a server-only module", () => {
    const clients = ALL.filter((f) => /^\s*["']use client["']/.test(f.s));
    expect(clients.length).toBeGreaterThan(0);
    for (const c of clients) for (const m of SERVER_SIDE) expect(c.s, `${c.p} imports ${m}`).not.toContain(m);
  });
  it("the Neon Auth cookie secret is read in one file only", () => {
    const readers = ALL.filter((f) => f.s.includes("NEON_AUTH_COOKIE_SECRET")).map((f) => f.p);
    expect(readers).toEqual([join("lib", "auth", "neon.ts")]);
  });
  it("the Vercel Blob read-write key is read in one server-only file; the browser only gets the Blob client", () => {
    const readers = ALL.filter((f) => f.s.includes("BLOB_READ_WRITE_TOKEN")).map((f) => f.p);
    expect(readers).toEqual([join("lib", "media", "kho.ts")]);
    const clients = ALL.filter((f) => /^\s*["']use client["']/.test(f.s));
    for (const c of clients) expect(c.s, c.p).not.toMatch(/from "@vercel\/blob"|import\("@vercel\/blob"\)/);
  });
  it("PostHog: the browser loads only posthog-js; posthog-node stays on the server", () => {
    const clients = ALL.filter((f) => /^\s*["']use client["']/.test(f.s));
    for (const c of clients) expect(c.s, c.p).not.toContain("posthog-node");
    const node = ALL.filter((f) => f.s.includes('from "posthog-node"')).map((f) => f.p);
    expect(node).toEqual([join("lib", "phan_tich", "loi_may_chu.ts")]);
    const js = ALL.filter((f) => f.s.includes('"posthog-js"')).map((f) => f.p);
    expect(js).toEqual([join("components", "PhanTich.tsx")]);
  });
  it("no NEXT_PUBLIC_ variable holds a secret", () => {
    for (const f of ALL) expect(f.s, f.p).not.toMatch(/NEXT_PUBLIC_[A-Z_]*(SERVICE|SECRET)/);
  });
  it("server-only modules declare it", () => {
    for (const m of SERVER_ONLY) {
      const f = ALL.find((x) => x.p === `${m}.ts`)!;
      expect(f.s, m).toContain('import "server-only"');
    }
  });
});
