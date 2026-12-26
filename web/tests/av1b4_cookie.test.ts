// @vitest-environment jsdom
// AV1 (ASVS 3.3.1): cookie của đường vào bằng mã mang `__Host-`; tên cũ còn đọc được và được xoá cùng lúc.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  COOKIE_GAN_LOI, COOKIE_GOI_Y_GAN, COOKIE_SU_KIEN_VAO, COOKIE_THIET_BI, docCookieVao, xoaCookieVao,
} from "@/lib/ma_ca_nhan/cookie";
import en from "../messages/en.json";
import vi_ from "../messages/vi.json";

const kho = (m: Record<string, string>) => ({ get: (k: string) => (k in m ? { value: m[k] } : undefined) });

describe("tên cookie của đường vào bằng mã", () => {
  it("đều mang __Host-", () => {
    expect([COOKIE_THIET_BI, COOKIE_GOI_Y_GAN, COOKIE_SU_KIEN_VAO, COOKIE_GAN_LOI])
      .toEqual(["__Host-cm_tb", "__Host-cm_goi_y_gan", "__Host-cm_su_kien_vao", "__Host-cm_gan_loi"]);
  });
  it("đọc tên mới trước, tên cũ sau", () => {
    expect(docCookieVao(kho({ "__Host-cm_tb": "moi", cm_tb: "cu" }), COOKIE_THIET_BI)).toBe("moi");
    expect(docCookieVao(kho({ cm_tb: "cu" }), COOKIE_THIET_BI)).toBe("cu");
    expect(docCookieVao(kho({}), COOKIE_THIET_BI)).toBeUndefined();
  });
  it("xoá cả hai tên; lệnh xoá tên mới có Secure", () => {
    const goi: unknown[] = [];
    xoaCookieVao({ set: (...a: unknown[]) => goi.push(a), delete: (t: string) => goi.push([t]) }, COOKIE_GAN_LOI);
    expect(goi).toEqual([["__Host-cm_gan_loi", "", { path: "/", secure: true, maxAge: 0 }], ["cm_gan_loi"]]);
  });
  it("không chỗ nào còn đọc hay xoá thẳng bằng kho cookie", () => {
    for (const f of ["src/app/[locale]/vao/actions.ts", "src/app/[locale]/vao/gan_actions.ts", "src/components/vao/GoiYGan.tsx"]) {
      expect(readFileSync(f, "utf8"), f).not.toMatch(/store\.delete\(COOKIE_|store\.get\(COOKIE_\w+\)\?\.value/);
    }
  });
  it.each([["vi", vi_], ["en", en]] as const)("chính sách %s nói __Host- cho mọi cookie cm_", (_n, m) => {
    const c = m.privacy.sections.find((s) => /cookie/i.test(s.title))!.body;
    expect(c).toMatch(/cm_\*[^\n]*__Host-|__Host-[^\n]*cm_\*/);
  });
});
