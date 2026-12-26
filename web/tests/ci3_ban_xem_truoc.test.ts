import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const cauHinh = JSON.parse(readFileSync(resolve(__dirname, "../vercel.json"), "utf8"));
const luat: Record<string, boolean> = cauHinh.git.deploymentEnabled;

// Luật của Vercel: khớp nhiều mẫu thì chỉ cần một mẫu true là triển khai; không khớp mẫu nào thì triển khai.
function trienKhai(nhanh: string): boolean {
  const khop = Object.keys(luat).filter((mau) =>
    new RegExp(`^${mau.split("*").map((m) => m.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join("[^/]*")}$`).test(nhanh),
  );
  return khop.length === 0 || khop.some((mau) => luat[mau]);
}

describe("CI3: nhánh nào được Vercel tự triển khai", () => {
  it("main luôn được triển khai", () => {
    expect(luat.main).toBe(true);
    expect(trienKhai("main")).toBe(true);
  });
  it("nhánh claude/ không tự tạo bản xem trước", () => {
    expect(trienKhai("claude/ci3-ban-xem-truoc")).toBe(false);
  });
  it("nhánh claude/xem- vẫn có bản xem trước", () => {
    expect(trienKhai("claude/xem-trang-chu")).toBe(true);
  });
});
