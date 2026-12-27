import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { vaoBangMaFlow } = await import("../src/lib/ma_ca_nhan/vao");
const { bamBang, taoMa } = await import("../src/lib/ma_ca_nhan/ma");
const { dungBiMat } = await import("../src/lib/thong_bao/email");
type Deps = Parameters<typeof vaoBangMaFlow>[1];

const hong = async () => { throw new Error("mat ma hong"); };
const nen = (): Deps => ({
  pepper: "p".repeat(40),
  gioiHan: async () => ({ chan: false, can_xac_minh: false }),
  ghiThatBai: async () => {},
  vao: vi.fn(async () => ({ ok: true, data: { email: "a@b.vn", vai: "student" as const, org: "o", tai_khoan_moi: false, lan_dau_ma: false }, errors: [] })),
  bamMatKhau: async () => "bam",
  dangNhap: vi.fn(async () => ({ error: null })),
  xacMinh: async () => true,
});
const vao = (d: Deps, captcha: string | null = null) => vaoBangMaFlow({ ma: taoMa(), ip: "1.2.3.4", captchaToken: captcha, thietBiMoi: false }, d);

describe("AV1: mật mã hỏng thì đóng, không cho qua (ASVS 11.2.5)", () => {
  it("đường thường vào được (đối chứng)", async () => {
    expect((await vao(nen())).ok).toBe(true);
  });

  it("băm mật khẩu, kiểm captcha hay đăng nhập ném lỗi: không bao giờ thành công, không đăng nhập", async () => {
    for (const hu of [{ bamMatKhau: hong }, { xacMinh: hong }, { dangNhap: hong }] as Partial<Deps>[]) {
      const d = { ...nen(), ...hu };
      // Hành động máy chủ bắt lỗi ném ra và trả `vao.loi_chung`.
      await expect(vao(d, "token")).rejects.toThrow("mat ma hong");
      if (!hu.dangNhap) expect(d.dangNhap).not.toHaveBeenCalled();
    }
  });

  it("thiếu khoá băm thì không chạm CSDL", async () => {
    const d = { ...nen(), pepper: null };
    expect((await vao(d)).ok).toBe(false);
    expect(d.vao).not.toHaveBeenCalled();
  });

  it("so khớp bí mật: đầu vào hỏng là sai", () => {
    expect(bamBang("zz", "zz")).toBe(false);
    expect(bamBang("", "")).toBe(false);
    expect(dungBiMat("Bearer ", undefined)).toBe(false);
    expect(dungBiMat(null, "x".repeat(32))).toBe(false);
  });
});
