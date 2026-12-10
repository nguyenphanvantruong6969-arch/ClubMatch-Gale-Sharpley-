import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";

type Tree = { [key: string]: string | Tree };

function keys(tree: Tree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([k, v]) =>
    typeof v === "string" ? [prefix + k] : keys(v, `${prefix}${k}.`),
  );
}

describe("messages", () => {
  it("vi and en have exactly the same keys", () => {
    expect(keys(en as Tree).sort()).toEqual(keys(vi as Tree).sort());
  });
  it("no empty values", () => {
    const empty = (t: Tree): boolean =>
      Object.values(t).some((v) => (typeof v === "string" ? v.trim() === "" : empty(v)));
    expect(empty(en as Tree)).toBe(false);
    expect(empty(vi as Tree)).toBe(false);
  });
});
