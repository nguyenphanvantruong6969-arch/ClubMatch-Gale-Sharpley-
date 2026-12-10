import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";

type Tree = { [key: string]: string | Tree | Tree[] };

function keys(tree: Tree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([k, v]) =>
    typeof v === "string"
      ? [prefix + k]
      : Array.isArray(v)
        ? v.flatMap((item, i) => keys(item, `${prefix}${k}.${i}.`))
        : keys(v, `${prefix}${k}.`),
  );
}

describe("messages", () => {
  it("vi and en have exactly the same keys", () => {
    expect(keys(en as Tree).sort()).toEqual(keys(vi as Tree).sort());
  });
  it("no empty values", () => {
    const empty = (t: Tree): boolean =>
      Object.values(t).some((v) =>
        typeof v === "string" ? v.trim() === "" : Array.isArray(v) ? v.some(empty) : empty(v),
      );
    expect(empty(en as Tree)).toBe(false);
    expect(empty(vi as Tree)).toBe(false);
  });
});

describe("copy rules", () => {
  const strings = (t: Tree): string[] =>
    Object.values(t).flatMap((v) =>
      typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings) : strings(v),
    );
  it("no em dashes in visible copy", () => {
    for (const m of [en, vi] as Tree[]) for (const s of strings(m)) expect(s).not.toContain("\u2014");
  });
  it("Gale-Shapley is spelled correctly", () => {
    for (const m of [en, vi] as Tree[]) for (const s of strings(m)) expect(s).not.toMatch(/Sharpley/);
  });
});
