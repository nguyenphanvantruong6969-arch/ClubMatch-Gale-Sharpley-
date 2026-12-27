import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { taoSbom } from "../scripts/sbom.mjs";

const lock = JSON.parse(readFileSync(new URL("../package-lock.json", import.meta.url), "utf8"));
const req = readFileSync(new URL("../requirements.txt", import.meta.url), "utf8");

describe("AV1: danh mục thư viện (ASVS 15.1.2)", () => {
  const sbom = taoSbom(lock, req);
  const purl = new Set(sbom.components.map((c) => c.purl));

  it("liệt kê gói trực tiếp, gói kéo theo và gói Python", () => {
    for (const t of Object.keys(lock.packages[""].dependencies)) {
      const v = lock.packages[`node_modules/${t}`].version;
      expect(purl).toContain(`pkg:npm/${t.replace(/^@/, "%40")}@${v}`);
    }
    expect(purl).toContain("pkg:pypi/openpyxl@3.1.5");
    expect(sbom.components.length).toBeGreaterThan(Object.keys(lock.packages[""].dependencies).length + 50);
  });

  it("mọi gói npm lấy từ kho npm chính thức và có mã băm", () => {
    for (const [k, v] of Object.entries(lock.packages as Record<string, { resolved?: string; integrity?: string; inBundle?: boolean; link?: boolean }>)) {
      if (!k || v.link || v.inBundle) continue;
      expect(v.resolved, k).toMatch(/^https:\/\/registry\.npmjs\.org\//);
      expect(v.integrity, k).toBeTruthy();
    }
  });
});
