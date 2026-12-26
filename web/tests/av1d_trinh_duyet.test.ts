import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { COOKIE_TRINH_DUYET } from "../src/lib/giao_dien/trinh_duyet";

describe("AV1: lời nhắc trình duyệt cũ (ASVS 3.7.5)", () => {
  const css = readFileSync("src/app/globals.css", "utf8");

  it("quy tắc ẩn đứng ngoài @layer và chỉ ẩn khi trình duyệt có color-mix()", () => {
    const tu = css.indexOf("/* AV1 (ASVS 3.7.5)");
    expect(tu).toBeGreaterThan(0);
    const khoi = css.slice(tu);
    expect(khoi).toContain("@supports (color: color-mix(in srgb, red, blue)) { .canh-cu { display: none; } }");
    expect(khoi).not.toMatch(/@layer\s+\w+\s*\{/);
    // Mọi khối @layer phía trước đã đóng: số ngoặc mở và đóng bằng nhau.
    const truoc = css.slice(0, tu).replace(/\/\*[\s\S]*?\*\//g, "");
    expect(truoc.split("{").length).toBe(truoc.split("}").length);
  });

  it("chính sách quyền riêng tư (VI, EN) kê cookie nhớ lời nhắc", () => {
    for (const m of [vi, en]) expect(m.privacy.sections[3].body).toContain(COOKIE_TRINH_DUYET);
  });
});
