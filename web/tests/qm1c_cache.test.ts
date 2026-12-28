import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";
import { CHU_KY_DEM_CHO_GIAY } from "../src/lib/hoc_ky/phieu_dang_ky";

const doc = (p: string) => readFileSync(p, "utf-8");

describe("QM1-c: bớt lời gọi lặp", () => {
  it("phiên, người đang đăng nhập và trường chỉ đọc một lần mỗi lượt dựng trang (React cache)", () => {
    expect(doc("src/lib/auth/phien.ts")).toMatch(/export const layPhien = cache\(/);
    expect(doc("src/lib/auth/session.ts")).toMatch(/export const currentUser = cache\(/);
    expect(doc("src/lib/hoc_ky/du_lieu.ts")).toMatch(/export const docOrg = cache\(/);
  });

  it("không giữ gì dùng chung giữa các yêu cầu: không unstable_cache, không 'use cache'", () => {
    for (const p of ["src/lib/auth/phien.ts", "src/lib/auth/session.ts", "src/lib/hoc_ky/du_lieu.ts"]) {
      expect(doc(p), p).not.toMatch(/unstable_cache|["']use cache["']/);
    }
  });

  it("logo được trình duyệt giữ 7 ngày như biểu tượng ứng dụng", async () => {
    const ds = await nextConfig.headers!();
    const luu = ds.filter((r) => r.source.includes("logo.svg")).flatMap((r) => r.headers).filter((h) => h.key === "Cache-Control");
    expect(luu).toEqual([{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }]);
  });

  it("bộ đếm chỗ của học sinh hỏi mỗi 30 giây", () => expect(CHU_KY_DEM_CHO_GIAY).toBe(30));
});
