import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { bamMa, taoMa, dinhDang } from "../src/lib/ma_ca_nhan/ma";
import { bamMatKhauBetterAuth } from "../src/lib/ma_ca_nhan/mat_khau";
import { bamIp, khoaIp, vaoBangMaFlow, type DepsVao, type KetQuaVao } from "../src/lib/ma_ca_nhan/vao";
import { PRIVATE_PAGES } from "../src/i18n/routes";
import { SU_KIEN_PHEU } from "../src/lib/phan_tich/su_kien";

const PEPPER = "q".repeat(40);
const KQ: KetQuaVao = { email: "x@ma.clubmatch.invalid", vai: "student", org: "o1", tai_khoan_moi: true, lan_dau_ma: true };

function deps(o: Partial<DepsVao> = {}) {
  const d = {
    pepper: PEPPER,
    gioiHan: vi.fn(async () => ({ chan: false, can_xac_minh: false })),
    ghiThatBai: vi.fn(async () => {}),
    vao: vi.fn(async () => ({ ok: true, data: KQ, errors: [] })),
    bamMatKhau: vi.fn(async (m: string) => `mk(${m.length})`),
    dangNhap: vi.fn(async () => ({ error: null })),
    xacMinh: vi.fn(async () => true),
    ...o,
  };
  return d;
}
const vao = (ma: unknown, d: DepsVao, extra: { captchaToken?: string | null; thietBiMoi?: boolean } = {}) =>
  vaoBangMaFlow({ ma, ip: "203.0.113.7", captchaToken: extra.captchaToken ?? null, thietBiMoi: extra.thietBiMoi ?? false }, d);

describe("MD4 băm mật khẩu kiểu Better Auth", () => {
  it("khớp véc-tơ đã đăng nhập được thật trên Neon Auth (MD4A_KET_QUA.md, kết quả 6)", async () => {
    expect(await bamMatKhauBetterAuth("MD4ATHU1SQL2CODE", "c80e86e578c6ebdf79a67f12f5124903")).toBe(
      "c80e86e578c6ebdf79a67f12f5124903:45fd84491fb999fc3804ce22ff5d78d1dd37ff39a88d4f8a7c4a22e570128db376adb72b7cf1d2671a95327e59b4e416a28d5c8c435f292b740a93a925a999b7",
    );
  });
  it("muối ngẫu nhiên, đúng dạng hàm SQL chấp nhận", async () => {
    const a = await bamMatKhauBetterAuth("ABC");
    const b = await bamMatKhauBetterAuth("ABC");
    expect(a).toMatch(/^[0-9a-f]{32}:[0-9a-f]{128}$/);
    expect(a).not.toBe(b);
  });
});

describe("MD4 vaoBangMaFlow", () => {
  it("đúng mã: CSDL nhận bản băm + IP đã băm (không mã gốc, không IP thật); Neon Auth nhận mã chuẩn", async () => {
    const ma = taoMa();
    const d = deps();
    const kq = await vao(dinhDang(ma).toLowerCase(), d, { thietBiMoi: true });
    expect(kq).toEqual({ ok: true, data: KQ, errors: [] });
    const [bam, ip, mk, moi] = (d.vao as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as unknown as [string, string, string, boolean];
    expect(bam).toBe(bamMa(ma, PEPPER));
    expect(ip).toBe(bamIp("203.0.113.7", PEPPER));
    expect(ip).not.toContain("203.0.113.7");
    expect(mk).toBe(`mk(${ma.length})`);
    expect(moi).toBe(true);
    expect((d.vao as unknown as ReturnType<typeof vi.fn>).mock.calls[0][4]).toBe(false); // chưa xác minh Turnstile
    expect(JSON.stringify((d.vao as unknown as ReturnType<typeof vi.fn>).mock.calls)).not.toContain(ma);
    expect(d.dangNhap).toHaveBeenCalledWith(KQ.email, ma);
    expect(d.ghiThatBai).not.toHaveBeenCalled();
  });

  it("chưa có pepper -> chua_cau_hinh, không chạm gì", async () => {
    const d = deps({ pepper: null });
    expect((await vao(taoMa(), d)).errors[0].code).toBe("vao.chua_cau_hinh");
    expect(d.gioiHan).not.toHaveBeenCalled();
  });

  it("IP bị chặn -> qua_nhieu_lan_thu, kể cả mã đúng", async () => {
    const d = deps({ gioiHan: vi.fn(async () => ({ chan: true, can_xac_minh: true })) });
    expect((await vao(taoMa(), d)).errors[0].code).toBe("vao.qua_nhieu_lan_thu");
    expect(d.vao).not.toHaveBeenCalled();
  });

  it("GL9: IP bị chặn nhưng đã qua Turnstile -> mã vẫn được tra; token hỏng thì không tra", async () => {
    const gioiHan = vi.fn(async () => ({ chan: true, can_xac_minh: true }));
    const d = deps({ gioiHan, xacMinh: vi.fn(async (t) => t === "tok") });
    expect((await vao(taoMa(), d, { captchaToken: "hong" })).errors[0].code).toBe("vao.qua_nhieu_lan_thu");
    expect(d.vao).not.toHaveBeenCalled();
    expect((await vao(taoMa(), d, { captchaToken: "tok" })).ok).toBe(true);
    expect((d.vao as unknown as ReturnType<typeof vi.fn>).mock.calls[0][4]).toBe(true);
    expect((await vao("sai", d, { captchaToken: "tok" })).errors[0].code).toBe("vao.qua_nhieu_lan_thu");
    expect(d.ghiThatBai).toHaveBeenCalledTimes(1);
  });

  it("vượt ngưỡng -> cần Turnstile; có token hợp lệ thì vào được", async () => {
    const d = deps({ gioiHan: vi.fn(async () => ({ chan: false, can_xac_minh: true })), xacMinh: vi.fn(async (t) => t === "tok") });
    expect((await vao(taoMa(), d)).errors[0].code).toBe("vao.can_xac_minh");
    expect(d.vao).not.toHaveBeenCalled();
    expect((await vao(taoMa(), d, { captchaToken: "tok" })).ok).toBe(true);
    expect((d.vao as unknown as ReturnType<typeof vi.fn>).mock.calls[0][4]).toBe(true); // CSDL biết đã xác minh
  });

  it("CSDL đòi xác minh (vượt ngưỡng giữa chừng) -> vao.can_xac_minh để trang hiện Turnstile", async () => {
    const d = deps({ vao: vi.fn(async () => ({ ok: false, data: null, errors: [{ code: "can_xac_minh" }] })) });
    expect((await vao(taoMa(), d)).errors[0].code).toBe("vao.can_xac_minh");
  });

  it("sai dạng (gõ nhầm 1 ký tự) -> ma_go_sai, vẫn tính một lần sai, không tra CSDL", async () => {
    const ma = taoMa();
    const nham = ma.slice(0, 3) + (ma[3] === "A" ? "B" : "A") + ma.slice(4);
    const d = deps();
    expect((await vao(nham, d)).errors[0].code).toBe("vao.ma_go_sai");
    expect(d.ghiThatBai).toHaveBeenCalledWith(bamIp("203.0.113.7", PEPPER));
    expect(d.vao).not.toHaveBeenCalled();
    expect((await vao(12345, d)).errors[0].code).toBe("vao.ma_go_sai");
  });

  it("lỗi của CSDL đổi sang mã vao.*; mã lạ -> loi_chung", async () => {
    for (const c of ["ma_sai", "qua_nhieu_lan_thu", "da_co_tai_khoan", "thu_lai_sau", "che_do_chi_doc", "khong_con_thanh_vien"]) {
      const d = deps({ vao: vi.fn(async () => ({ ok: false, data: null, errors: [{ code: c }] })) });
      expect((await vao(taoMa(), d)).errors[0].code).toBe(`vao.${c}`);
      expect(d.dangNhap).not.toHaveBeenCalled();
    }
    const d = deps({ vao: vi.fn(async () => ({ ok: false, data: null, errors: [{ code: "la_hoac" }] })) });
    expect((await vao(taoMa(), d)).errors[0].code).toBe("vao.loi_chung");
  });

  it("Neon Auth 429 -> thu_lai_sau; lỗi khác -> loi_chung", async () => {
    const a = deps({ dangNhap: vi.fn(async () => ({ error: { status: 429 } })) });
    expect((await vao(taoMa(), a)).errors[0].code).toBe("vao.thu_lai_sau");
    const b = deps({ dangNhap: vi.fn(async () => ({ error: { status: 401 } })) });
    expect((await vao(taoMa(), b)).errors[0].code).toBe("vao.loi_chung");
  });
});

describe("MD4 khoá IP", () => {
  it("IPv4 nguyên địa chỉ; IPv6 theo khối /64; thiếu IP gộp '?'", () => {
    expect(khoaIp("203.0.113.7")).toBe("203.0.113.7");
    expect(khoaIp("2001:db8:1:2:aaaa:bbbb:cccc:dddd")).toBe("2001:db8:1:2::/64");
    expect(khoaIp("2001:0db8:0001:0002::1")).toBe("2001:db8:1:2::/64");
    expect(khoaIp("2001:db8::1")).toBe("2001:db8:0:0::/64");
    expect(khoaIp("[2001:db8:1:2::ffff]")).toBe("2001:db8:1:2::/64");
    expect(khoaIp("::ffff:198.51.100.4")).toBe("198.51.100.4");
    expect(khoaIp(null)).toBe("?");
    expect(bamIp("2001:db8:1:2::1", PEPPER)).toBe(bamIp("2001:db8:1:2:ffff::9", PEPPER));
  });
});

describe("MD4 trang và phễu", () => {
  it("/vao là trang riêng (noindex), không vào sitemap", () => {
    expect(PRIVATE_PAGES).toContain("/vao");
  });
  it("phễu chỉ ba sự kiện, không gửi thuộc tính", () => {
    expect(SU_KIEN_PHEU).toEqual(["vao_ma_thanh_cong", "mo_phieu", "nop_phieu"]);
    expect(readFileSync("src/components/PhanTich.tsx", "utf8")).toContain("posthog.capture(t, {})");
  });
  it("trang /vao xoá #ma= khỏi địa chỉ, form chỉ dùng phần thuần (không crypto) của mã", () => {
    const f = readFileSync("src/components/vao/VaoForm.tsx", "utf8");
    expect(f).toContain("history.replaceState");
    expect(f).toContain('from "@/lib/ma_ca_nhan/ma_chung"');
    expect(f).not.toMatch(/from "@\/lib\/ma_ca_nhan\/ma"/);
    expect(readFileSync("src/lib/ma_ca_nhan/ma_chung.ts", "utf8")).not.toMatch(/node:crypto|server-only/);
  });
  it("GL9: bị báo quá nhiều lần thử thì form vẫn hiện Turnstile để người có mã đúng vào được", () => {
    expect(readFileSync("src/components/vao/VaoForm.tsx", "utf8")).toMatch(/canXacMinh = .*"vao\.can_xac_minh".*"vao\.qua_nhieu_lan_thu"/);
  });
  it("action vào bằng mã không ghi log", () => {
    for (const p of ["src/app/[locale]/vao/actions.ts", "src/lib/ma_ca_nhan/vao.ts", "src/lib/ma_ca_nhan/mat_khau.ts"]) {
      expect(readFileSync(p, "utf8")).not.toMatch(/console\./);
    }
  });
});
