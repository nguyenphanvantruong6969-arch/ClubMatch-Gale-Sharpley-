import { describe, expect, it } from "vitest";
import { portalFor } from "../../src/lib/auth/portal";

const m = (role: string, slug: string, status = "active", joined_at: string | null = null) => ({ role, status, slug, joined_at });

describe("portalFor", () => {
  it("platform admin goes to /super", () => {
    expect(portalFor(true, [m("student", "a")])).toEqual({ route: "/super" });
  });
  it("picks the strongest active role, then earliest joined", () => {
    expect(portalFor(false, [m("student", "a"), m("school_admin", "b")])).toEqual({ route: "/a/[org]", org: "b" });
    expect(portalFor(false, [m("club_staff", "c"), m("student", "a")])).toEqual({ route: "/t/[org]", org: "c" });
    expect(portalFor(false, [m("student", "z", "active", "2026-02-01"), m("student", "y", "active", "2026-01-01")])).toEqual({ route: "/s/[org]", org: "y" });
  });
  it("sends a parent-only account to the parent page, any other active role first", () => {
    expect(portalFor(false, [m("parent", "d")])).toEqual({ route: "/parent" });
    expect(portalFor(false, [m("parent", "d"), m("student", "a")])).toEqual({ route: "/s/[org]", org: "a" });
  });
  it("ignores pending, invited and left memberships", () => {
    expect(portalFor(false, [m("school_admin", "a", "pending"), m("student", "b", "invited"), m("student", "c", "left"), m("parent", "d", "pending")])).toBeNull();
    expect(portalFor(false, [])).toBeNull();
  });
});
