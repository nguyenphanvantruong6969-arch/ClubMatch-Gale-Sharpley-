import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";

type QA = { q: string; a: string };
type Group = { title: string; items: QA[] };

const VI = vi as unknown as { faq: { groups: Group[] }; how: { steps: { s1: { types: Array<{ name: string; body: string }>; medals: string; body: string } } } };
const EN = en as unknown as typeof VI;

describe("UI7: FAQ is grouped so a reader scans a few headings, not 13 questions", () => {
  it("has 3 groups of at most 6 questions each, same shape in vi and en", () => {
    for (const m of [VI, EN]) {
      expect(m.faq.groups).toHaveLength(3);
      for (const g of m.faq.groups) {
        expect(g.title.trim()).not.toBe("");
        expect(g.items.length).toBeGreaterThan(0);
        expect(g.items.length).toBeLessThanOrEqual(6);
      }
    }
    expect(VI.faq.groups.map((g) => g.items.length)).toEqual(EN.faq.groups.map((g) => g.items.length));
  });
  it("keeps every question (13 in total)", () => {
    expect(VI.faq.groups.flatMap((g) => g.items)).toHaveLength(13);
  });
  it("vi says buổi (session), not ngày (day), for medals and late registration", () => {
    const all = VI.faq.groups.flatMap((g) => g.items.map((i) => i.a)).join(" ") + " " + VI.how.steps.s1.medals;
    expect(all).not.toMatch(/Mỗi ngày|trong ngày/);
  });
});

describe("UI8: How it works step 1 is chunked", () => {
  it("lists the three club types as separate items and keeps medals in their own sentence", () => {
    for (const m of [VI, EN]) {
      expect(m.how.steps.s1.types).toHaveLength(3);
      expect(m.how.steps.s1.medals.trim()).not.toBe("");
      expect(m.how.steps.s1.body.length).toBeLessThan(120);
    }
  });
});
