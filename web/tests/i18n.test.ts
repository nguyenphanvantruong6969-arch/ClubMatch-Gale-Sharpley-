import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";

type Node = string | Node[] | { [key: string]: Node };

/** Every string leaf with its dotted path (array items by index). */
function leaves(node: Node, path = ""): Array<[string, string]> {
  if (typeof node === "string") return [[path, node]];
  if (Array.isArray(node)) return node.flatMap((n, i) => leaves(n, `${path}.${i}`));
  return Object.entries(node).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
}

const EN = leaves(en as Node);
const VI = leaves(vi as Node);

describe("messages", () => {
  it("vi and en have exactly the same keys", () => {
    expect(EN.map(([k]) => k).sort()).toEqual(VI.map(([k]) => k).sort());
  });
  it("no empty values", () => {
    for (const [k, v] of [...EN, ...VI]) expect(v.trim(), k).not.toBe("");
  });
});

describe("copy rules", () => {
  it("no em dashes in visible copy", () => {
    for (const [k, v] of [...EN, ...VI]) expect(v, k).not.toContain("—");
  });
  it("Gale-Shapley is spelled correctly", () => {
    for (const [k, v] of [...EN, ...VI]) expect(v, k).not.toMatch(/Sharpley/);
  });
  it("no real-looking statistics: any percentage sign is absent from copy", () => {
    for (const [k, v] of [...EN, ...VI]) expect(v, k).not.toContain("%");
  });
});
