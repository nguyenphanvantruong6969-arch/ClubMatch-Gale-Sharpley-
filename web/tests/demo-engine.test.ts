import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { runDemo, type DemoClub, type DemoStudent } from "../src/lib/demo/engine";

interface Fixture {
  id: string;
  clubs: DemoClub[];
  students: DemoStudent[];
  expected: { assignment: Record<string, string | null>; choiceRank: Record<string, number | null> };
}

const DIR = join(__dirname, "fixtures");
const files = readdirSync(DIR).filter((f) => /^demo_.*\.json$/.test(f)).sort();
const load = (f: string) => JSON.parse(readFileSync(join(DIR, f), "utf-8")) as Fixture;

describe("demo engine parity with the kiosk (fixtures from run_pipeline)", () => {
  it("has the three scenarios", () => expect(files).toHaveLength(3));
  for (const f of files) {
    it(`${f}: full matching and choice ranks equal the kiosk's match_results`, () => {
      const fx = load(f);
      const out = runDemo(fx.clubs, fx.students);
      expect(out.assignment).toEqual(fx.expected.assignment);
      expect(out.choiceRank).toEqual(fx.expected.choiceRank);
    });
  }
});

describe("demo engine behaviour", () => {
  const club = (id: string, capacity: number): DemoClub => ({ id, capacity, selective: false });
  const stu = (id: string, lottery: number, ...prefs: Array<[string, number | null]>): DemoStudent => ({
    id, name: id, lottery, prefs: prefs.map(([c, score]) => ({ club: c, score })),
  });

  it("the lottery breaks ties at a club without scores (lower number first)", () => {
    const out = runDemo([club("a", 1)], [stu("x", 5, ["a", null]), stu("y", 2, ["a", null])]);
    expect(out.assignment).toEqual({ x: null, y: "a" });
  });
  it("a higher score beats a better lottery number; scored students come before unscored ones", () => {
    const out = runDemo(
      [club("a", 1)],
      [stu("x", 0, ["a", null]), stu("y", 9, ["a", 6]), stu("z", 5, ["a", 8])],
    );
    expect(out.assignment).toEqual({ x: null, y: null, z: "a" });
  });
  it("a bumped student moves to the next choice and every proposal is logged", () => {
    const out = runDemo(
      [club("a", 1), club("b", 1)],
      [stu("x", 0, ["a", null], ["b", null]), stu("y", 1, ["a", null], ["b", null])],
    );
    expect(out.assignment).toEqual({ x: "a", y: "b" });
    expect(out.choiceRank).toEqual({ x: 1, y: 2 });
    expect(out.events.filter((e) => e.kind === "reject")).toHaveLength(1);
    expect(out.rounds).toBe(2);
  });
  it("a student who runs out of choices is unmatched", () => {
    const out = runDemo([club("a", 1)], [stu("x", 0, ["a", null]), stu("y", 1, ["a", null])]);
    expect(out.assignment.y).toBeNull();
    expect(out.events.some((e) => e.kind === "out" && e.student === "y")).toBe(true);
  });
  it("is deterministic", () => {
    const fx = load(files[0]);
    expect(runDemo(fx.clubs, fx.students)).toEqual(runDemo(fx.clubs, fx.students));
  });
});

import { viewAt } from "../src/lib/demo/view";

describe("demo stage view", () => {
  it("replays the events: the final view matches the final matching", () => {
    for (const f of files) {
      const fx = load(f);
      const out = runDemo(fx.clubs, fx.students);
      const v = viewAt(out.events, out.events.length, fx.clubs, fx.students);
      for (const s of fx.students) {
        const want = out.assignment[s.id];
        expect(v.students[s.id].state === "held" ? (v.students[s.id] as { club: string }).club : null).toBe(want);
      }
      for (const c of fx.clubs) {
        expect(v.heldCount[c.id]).toBe(Object.values(out.assignment).filter((x) => x === c.id).length);
      }
    }
  });
  it("step 0 shows everyone idle", () => {
    const fx = load(files[0]);
    const v = viewAt(runDemo(fx.clubs, fx.students).events, 0, fx.clubs, fx.students);
    expect(Object.values(v.students).every((s) => s.state === "idle")).toBe(true);
  });
});
