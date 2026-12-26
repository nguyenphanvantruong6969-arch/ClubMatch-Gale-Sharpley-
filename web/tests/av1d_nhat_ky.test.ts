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

describe("AV1: lớp kiểm soát hỏng được ghi (ASVS 16.3.4)", () => {
  it("Turnstile không gọi được thì ghi; người dùng trượt kiểm thì không", async () => {
    const { verifyTurnstile } = await import("../src/lib/auth/turnstile");
    const ghi = vi.spyOn(console, "log").mockImplementation(() => {});
    const truot = async () => new Response(JSON.stringify({ success: false }));
    expect(await verifyTurnstile("t", { secret: "s", fetcher: truot as typeof fetch })).toBe(false);
    expect(ghi).not.toHaveBeenCalled();
    const hong = async () => { throw new Error("tls"); };
    expect(await verifyTurnstile("t", { secret: "s", fetcher: hong as typeof fetch })).toBe(false);
    expect(JSON.parse(String(ghi.mock.calls[0][0]))).toMatchObject({ su_kien: "loi_kiem_soat", ly_do: "turnstile" });
  });
});

describe("AV1: log máy chủ cùng một dạng JSON (ASVS 16.2.4)", () => {
  it("lỗi và báo cáo CSP là một dòng JSON; tên lỗi lạ bị thay", async () => {
    const { ghiCsp, ghiLoi } = await import("../src/lib/bao_mat/nhat_ky_bao_mat");
    const loi = vi.spyOn(console, "error").mockImplementation(() => {});
    const canh = vi.spyOn(console, "warn").mockImplementation(() => {});
    ghiLoi("/api/cron/thong-bao", "email a@b.vn");
    ghiCsp("script-src", "https://a.test");
    expect(JSON.parse(String(loi.mock.calls[0][0]))).toMatchObject({ loai: "loi", noi: "/api/cron/thong-bao", ten: "Error" });
    expect(JSON.parse(String(canh.mock.calls[0][0]))).toMatchObject({ loai: "csp", chi_thi: "script-src", goc: "https://a.test" });
  });
});
