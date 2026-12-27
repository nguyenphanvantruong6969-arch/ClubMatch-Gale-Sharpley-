import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const web = join(__dirname, "..");
const design = readFileSync(join(web, "..", "DESIGN.md"), "utf8");
/** Mã mọi luật khai trong các bảng luật: dòng bắt đầu bằng `| **L1. …`. */
const luat = [...design.matchAll(/^\| \*\*([LSHV]\d+)\./gm)].map((m) => m[1]);
const muc = design.slice(design.indexOf("### How each law is checked"), design.indexOf("### Before you say a page is done"));
const dong = [...muc.matchAll(/^\| ([LSHV]\d+) \| (\w+) \| ([^|]*)\|$/gm)].map(([, ma, muc_, tep]) => ({ ma, muc: muc_, tep: tep.split(",").map((t) => t.trim()).filter(Boolean) }));

describe("BT15: mỗi luật được test giữ hoặc ghi là lời khuyên", () => {
  it("mỗi luật có đúng một dòng", () => {
    expect(luat.length).toBeGreaterThanOrEqual(64);
    expect(dong.map((d) => d.ma).sort()).toEqual([...luat].sort());
  });

  it("dòng ghi test thì tệp kiểm có thật; dòng lời khuyên không ghi tệp", () => {
    for (const d of dong) {
      expect(["test", "partly", "advice"], d.ma).toContain(d.muc);
      expect(d.tep.length > 0, d.ma).toBe(d.muc !== "advice");
      for (const t of d.tep) {
        expect(existsSync(join(web, "tests", `${t}.test.ts`)) || existsSync(join(web, "scripts", `${t}.mjs`)), `${d.ma}: ${t}`).toBe(true);
      }
    }
  });
});
