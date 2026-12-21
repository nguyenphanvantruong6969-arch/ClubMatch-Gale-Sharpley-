import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { runDemo } from "../src/lib/demo/engine";
import { SCENARIOS } from "../src/lib/demo/scenarios";
import { groupByRound } from "../src/lib/demo/vong";

const read = (p: string) => readFileSync(join(__dirname, "..", p), "utf-8");

describe("PX5 groupByRound", () => {
  for (const sc of SCENARIOS) {
    it(`${sc.id}: keeps every engine event, in order, grouped by ascending round`, () => {
      const { events, rounds } = runDemo(sc.clubs, sc.students);
      const groups = groupByRound(events);
      expect(groups.flatMap((g) => g.events)).toEqual(events);
      const nums = groups.map((g) => g.round);
      expect(nums).toEqual([...nums].sort((a, b) => a - b));
      expect(new Set(nums).size).toBe(nums.length);
      expect(nums[nums.length - 1]).toBe(rounds);
      for (const g of groups) for (const e of g.events) expect(e.round).toBe(g.round);
    });
  }
  it("empty input gives no groups", () => expect(groupByRound([])).toEqual([]));
});

describe("PX5 landing wiring", () => {
  it("the landing page does not import the engine or fixtures directly (lazy)", () => {
    const page = read("src/app/[locale]/page.tsx");
    expect(page).toContain("GsMoPhongLazy");
    expect(page).not.toMatch(/lib\/demo\//);
    expect(page).not.toMatch(/GsMoPhong["']/);
  });
  it("the lazy wrapper loads the heavy part with a dynamic import after the section nears the viewport", () => {
    const w = read("src/components/trang/GsMoPhongLazy.tsx");
    expect(w).toMatch(/import\(["']\.\/GsMoPhong["']\)/);
    expect(w).toContain("IntersectionObserver");
  });
  it("the animation has a reduced-motion static fallback and labels the data as illustrative", () => {
    const c = read("src/components/trang/GsMoPhong.tsx");
    expect(c).toContain("prefers-reduced-motion");
    expect(c).toContain(`useTranslations("px5")`);
    expect(c).toContain(`t("label")`);
  });
  it("uses only the engine events (no own matching logic)", () => {
    const c = read("src/components/trang/GsMoPhong.tsx");
    expect(c).toContain("runDemo");
    expect(c).toContain("viewAt");
  });
});

describe("PX5 messages", () => {
  const keys = (o: unknown): string[] =>
    typeof o === "string" ? [""] : Object.entries(o as object).flatMap(([k, v]) => keys(v).map((s) => (s ? `${k}.${s}` : k)));
  it("px5 namespace exists with the same keys in vi and en", () => {
    const a = keys((vi as Record<string, unknown>).px5).sort();
    const b = keys((en as Record<string, unknown>).px5).sort();
    expect(a.length).toBeGreaterThan(8);
    expect(a).toEqual(b);
  });
});
