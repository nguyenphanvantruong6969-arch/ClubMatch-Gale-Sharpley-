import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { runDemo } from "../src/lib/demo/engine";
import { SCENARIOS } from "../src/lib/demo/scenarios";
import { dungKhung } from "../src/lib/demo/khung";
import { viewAt } from "../src/lib/demo/view";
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
  // PX11 (Truong, 2026-12-22, làm lại trang đầu): bảng ghế nằm ở đầu trang nên có sẵn trong HTML; mã vẫn ở gói riêng, chỉ tự chạy khi đã hiện.
  it("the wrapper keeps the heavy part in its own chunk and only lets it play once it is on screen", () => {
    const w = read("src/components/trang/GsMoPhongLazy.tsx");
    expect(w).toMatch(/import\(["']\.\/GsMoPhong["']\)/);
    expect(w).toContain("IntersectionObserver");
  });
  it("reduced motion never autoplays or slides, and the data is labelled as illustrative", () => {
    const c = read("src/components/trang/GsMoPhong.tsx");
    expect(c).toContain("prefers-reduced-motion");
    expect(c).toMatch(/thay && !reduced/);
    expect(c).toContain(`useTranslations("px5")`);
    expect(c).toContain(`t("label")`);
    const css = read("src/components/trang/GsMoPhong.css");
    const giam = css.indexOf("prefers-reduced-motion: no-preference");
    expect(giam).toBeGreaterThan(0);
    expect(css.slice(0, giam)).not.toMatch(/transition|animation/);
  });
  it("uses only the engine events (no own matching logic)", () => {
    const c = read("src/components/trang/GsMoPhong.tsx");
    expect(c).toContain("runDemo");
    expect(c).toContain("dungKhung");
    expect(c).not.toMatch(/\.sort\(/);
  });
});

describe("PX11 dungKhung", () => {
  for (const sc of SCENARIOS) {
    const { events, assignment, rounds } = runDemo(sc.clubs, sc.students);
    const khung = dungKhung(events, sc.clubs, sc.students);
    it(`${sc.id}: hai khung mỗi vòng, khung cuối đúng kết quả của engine và của kiosk`, () => {
      expect(khung).toHaveLength(rounds * 2);
      const cuoi = khung[khung.length - 1].cot;
      for (const s of sc.students) {
        const o = sc.clubs.find((c) => cuoi[c.id].giu.includes(s.id))?.id ?? null;
        expect(o).toBe(assignment[s.id]);
        expect(o).toBe(sc.expected.assignment[s.id]);
      }
    });
    it(`${sc.id}: sau mỗi lần xét khớp viewAt, không vượt số chỗ, mỗi bạn chỉ ở một cột`, () => {
      for (const k of khung) {
        const ids = sc.clubs.flatMap((c) => [...k.cot[c.id].giu, ...k.cot[c.id].xin, ...k.cot[c.id].loai]);
        expect(new Set(ids).size).toBe(ids.length);
        if (k.pha === "xin") continue;
        const v = viewAt(events, events.filter((e) => e.round <= k.round).length, sc.clubs, sc.students);
        for (const c of sc.clubs) {
          expect(k.cot[c.id].giu.length).toBeLessThanOrEqual(c.capacity);
          expect(k.cot[c.id].giu.length).toBe(v.heldCount[c.id]);
          for (const id of k.cot[c.id].giu) expect(v.students[id]).toEqual({ state: "held", club: c.id });
        }
        for (const r of k.tuChoi) expect(r.giu.length).toBe(sc.clubs.find((c) => c.id === r.club)!.capacity);
      }
    });
  }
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
