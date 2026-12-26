import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ghiSuKien } from "../src/lib/bao_mat/nhat_ky_bao_mat";

const doc = (f: () => void) => {
  const ghi = vi.spyOn(console, "log").mockImplementation(() => {});
  f();
  return ghi.mock.calls.map((c) => String(c[0]));
};
afterEach(() => vi.restoreAllMocks());

describe("AV1: nhật ký sự kiện bảo mật (ASVS 16.3)", () => {
  it("một dòng JSON có lúc nào, việc gì, kết quả, ai, ở đâu", () => {
    const [dong] = doc(() => ghiSuKien("phan_quyen", "tu_choi", { uid: "00000000-0000-0000-0000-000000000001", duong: "/a/[org]" }));
    const o = JSON.parse(dong);
    expect(o).toMatchObject({ loai: "bao_mat", su_kien: "phan_quyen", ket_qua: "tu_choi", duong: "/a/[org]", uid: "00000000-0000-0000-0000-000000000001" });
    expect(new Date(o.luc).toISOString()).toBe(o.luc);
  });

  it("bỏ mọi giá trị không đúng dạng: email, mã, token, địa chỉ kèm chuỗi truy vấn", () => {
    const [dong] = doc(() => ghiSuKien("dang_nhap_ma_email", "that_bai", {
      lyDo: "ai@truong.edu.vn 123456", uid: "eyJhbGciOi.abc.def", duong: "/join?ma=K7QM3XPD",
    }));
    expect(Object.keys(JSON.parse(dong)).sort()).toEqual(["ket_qua", "loai", "luc", "su_kien"]);
  });

  it("các điểm đăng nhập và từ chối quyền đã gọi hàm ghi", () => {
    for (const p of [
      "src/app/[locale]/sign-in/actions.ts", "src/app/api/auth/callback/route.ts", "src/app/[locale]/sign-out/actions.ts",
      "src/app/[locale]/sessions/actions.ts", "src/lib/auth/guard.ts", "src/app/api/cron/thong-bao/route.ts",
    ]) expect(readFileSync(p, "utf8"), p).toContain("ghiSuKien(");
  });
});
