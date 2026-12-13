import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

const goc = new URL("..", import.meta.url).pathname;
function tep(dir: string, ra: string[] = []): string[] {
  for (const t of readdirSync(dir)) {
    const p = join(dir, t);
    if (statSync(p).isDirectory()) tep(p, ra);
    else if (/\.(ts|tsx)$/.test(t)) ra.push(p);
  }
  return ra;
}
const src = tep(join(goc, "src"));
const rel = (p: string) => relative(goc, p).split(sep).join("/");
const doc = (p: string) => readFileSync(p, "utf-8");

/** Đường dẫn được phép nhập `dich_vu` (đọc đáp án): chỉ phía giáo viên và đường xuất JSON. */
const DUOC_PHEP = [/^src\/app\/\[locale\]\/t\//, /^src\/app\/api\/thu-thach\//, /^src\/lib\/thu_thach\/dich_vu\.ts$/];

describe("đáp án không có đường nào sang phía học sinh", () => {
  it("quét được đủ tệp (chống quét rỗng)", () => expect(src.length).toBeGreaterThan(40));

  it("chỉ trang giáo viên và đường xuất JSON nhập dich_vu", () => {
    const vi_pham = src.filter((p) => /thu_thach\/dich_vu["']/.test(doc(p)) && !DUOC_PHEP.some((re) => re.test(rel(p)))).map(rel);
    expect(vi_pham).toEqual([]);
    const co = src.filter((p) => /thu_thach\/dich_vu["']/.test(doc(p))).map(rel);
    expect(co.length).toBeGreaterThanOrEqual(2);
  });

  it("bảng question_key chỉ được nhắc trong dich_vu.ts; DATABASE_URL (vai service_role) chỉ trong lib/db/admin.ts", () => {
    for (const p of src) {
      const r = rel(p);
      const khongChuThich = doc(p).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
      if (r !== "src/lib/thu_thach/dich_vu.ts") expect(khongChuThich, r).not.toMatch(/question_key/);
      if (r !== "src/lib/db/admin.ts") expect(khongChuThich, r).not.toMatch(/SERVICE_ROLE|DATABASE_URL|service_role/);
    }
  });

  it("không thành phần 'use client' nào nhập dich_vu, du_lieu của thử thách hay khóa", () => {
    for (const p of src.filter((x) => /^["']use client["']/.test(doc(x).trimStart()))) {
      expect(doc(p), rel(p)).not.toMatch(/thu_thach\/(dich_vu|du_lieu)/);
    }
  });

  it("các trang và thành phần dưới /s/ (học sinh) không nhập mô-đun soạn thử thách", () => {
    for (const p of src.filter((x) => /\/s\//.test(rel(x)) || /components\/hoc_sinh\//.test(rel(x)))) {
      expect(doc(p), rel(p)).not.toMatch(/thu_thach\/(dich_vu|du_lieu|ngan_hang)/);
    }
  });

  it("phía làm bài (lib/lam_bai, components/lam_bai, api/lam-bai, trang /s/) không nhập gì từ lib/thu_thach (soạn đề, đáp án)", () => {
    const phiaHocSinh = src.filter((x) => /^src\/(lib\/lam_bai|components\/lam_bai|app\/api\/lam-bai|app\/\[locale\]\/s)\//.test(rel(x)));
    expect(phiaHocSinh.length).toBeGreaterThanOrEqual(8);
    for (const p of phiaHocSinh) {
      const khongChuThich = doc(p).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
      expect(khongChuThich, rel(p)).not.toMatch(/from "[^"]*thu_thach\//);
      expect(khongChuThich, rel(p)).not.toMatch(/thu-thach\/ngan-hang/);
    }
  });

  it(".env.example chỉ có tên biến: chuỗi nối CSDL (vai service_role) và khóa Neon Auth không có giá trị", () => {
    const e = doc(join(goc, ".env.example"));
    expect(e).toMatch(/^DATABASE_URL=$/m);
    expect(e).toMatch(/^NEON_AUTH_COOKIE_SECRET=$/m);
    for (const dong of e.split("\n").filter((d) => /^[A-Z_]+=/.test(d))) expect(dong, dong).toMatch(/^[A-Z_]+=$/);
  });
});
