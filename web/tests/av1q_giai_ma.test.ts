import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { giaiMaMot } from "../src/lib/bao_mat/giai_ma";
import { chuanHoa, kiemMa } from "../src/lib/ma_ca_nhan/ma_chung";
import { safeNextPath } from "../src/lib/auth/safe-next";
import { chuanHoaMaMoi } from "../src/lib/thanh_vien/ma_moi";

const tep = (d: string): string[] => readdirSync(d, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? tep(join(d, e.name)) : /\.tsx?$/.test(e.name) ? [join(d, e.name)] : []));

describe("AV1: giải mã đúng một lần, ở chỗ chờ dữ liệu mã hoá (ASVS 1.1.1)", () => {
  it("chỉ hai tệp gọi decodeURIComponent", () => {
    const goi = tep("src").filter((p) => /decodeURI(Component)?\(|\bunescape\(/.test(readFileSync(p, "utf8"))).sort();
    // giai_ma: chuỗi người dùng dán. safe-next: giải thử để soát, vẫn trả chuỗi gốc.
    expect(goi).toEqual(["src/lib/auth/safe-next.ts", "src/lib/bao_mat/giai_ma.ts"]);
  });

  it("chuỗi mã hoá hai lần chỉ được mở một lớp", () => {
    expect(giaiMaMot("%2541")).toBe("%41");
    expect(chuanHoaMaMoi("https://x.vn/join#ma=%2541BCDE12345")).toBeNull();
    expect(safeNextPath("/a%252f%252fevil")).toBe("/a%252f%252fevil");
  });

  it("chuỗi hỏng không làm lỗi (trước đây mã cá nhân dán `#ma=%` ném URIError)", () => {
    expect(giaiMaMot("%zz")).toBe("%zz");
    expect(() => chuanHoa("https://x.vn/vao#ma=%")).not.toThrow();
    expect(kiemMa("#ma=%E0%A4%A").ok).toBe(false);
    expect(chuanHoaMaMoi("#ma=%")).toBeNull();
  });
});
