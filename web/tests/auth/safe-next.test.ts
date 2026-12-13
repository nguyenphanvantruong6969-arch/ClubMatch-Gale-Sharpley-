import { describe, expect, it } from "vitest";
import { safeNextPath } from "../../src/lib/auth/safe-next";

describe("safeNextPath (open redirect)", () => {
  it("keeps same-origin paths", () => {
    for (const p of ["/", "/sign-in", "/en/sign-in", "/dang-nhap?x=1", "/a/truong-1#top", "/s/abc?next=%2Ffoo"])
      expect(safeNextPath(p, "/fb")).toBe(p);
  });
  it("blocks every way to leave the origin", () => {
    const attacks = [
      "https://evil.example", "http://evil.example/x", "//evil.example", "///evil.example", "/\\evil.example", "\\\\evil.example",
      "/\\/evil.example", "javascript:alert(1)", "data:text/html,x", "evil.example", "", "   /x", "/ /evil", "/\t/evil.example",
      "/\n/evil.example", "/..//evil.example", "/a/../b", "/./a", "/a/..?x=1", "%2F%2Fevil.example", "/%2F%2Fevil.example", "/%5Cevil.example", "/%09/evil.example", "/%0d%0aSet-Cookie:a=b",
      "/x\u0000y", "mailto:a@b.c", "/" + "a".repeat(600),
    ];
    for (const a of attacks) expect(safeNextPath(a, "/fb"), JSON.stringify(a)).toBe("/fb");
  });
  it("handles non-strings and malformed encodings", () => {
    expect(safeNextPath(null, "/fb")).toBe("/fb");
    expect(safeNextPath(undefined)).toBe("/");
    expect(safeNextPath("/%E0%A4%A", "/fb")).toBe("/fb");
  });
});
