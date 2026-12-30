/** DN2 (Truong, 2026-12-30): "fix the odd design": nút ở trang đăng nhập và đăng xuất rộng bằng ô nhập. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const doc = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");

describe("DN2: trang một biểu mẫu", () => {
  it("nút rộng hết cột, đặt sau luật cỡ chung của NT2", () => {
    const css = doc("src/app/globals.css");
    const i = css.indexOf("\nmain .auth-page:not(.is-wide) .btn-block { inline-size: 100%; }");
    expect(i).toBeGreaterThan(css.indexOf("inline-size: min(var(--nut-rong)"));
  });
  it("nút đăng xuất và mọi nút đăng nhập đều là nút rộng hết cột", () => {
    expect(doc("src/components/SignOutForm.tsx")).toContain("btn btn-primary btn-block");
    const nut = doc("src/components/SignInForm.tsx").match(/<Button [^>]*>/g)!;
    expect(nut.filter((n) => !/\bblock\b/.test(n))).toEqual([]);
  });
});
