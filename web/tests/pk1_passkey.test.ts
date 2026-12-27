/** PK1 lô 1: bằng chứng phiên, mã khôi phục, kiểm chữ ký thật, và biến chung tắt thì không làm gì. CSDL giả lập ở đây;
 *  hàm SQL thật có tests/test_pk1_passkey.py. Dữ liệu MÔ PHỎNG. */
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const dung = vi.hoisted(() => ({ cookie: 0 }));
vi.mock("next/headers", () => ({ cookies: async () => { dung.cookie++; return { get: () => undefined, getAll: () => [] }; } }));
vi.mock("@neon/auth/next/server", () => ({ createNeonAuth: () => ({}) }));
import { bamMaDuPhong, bangChung, chuanMa, sha256Hex, taoMaDuPhong } from "@/lib/passkey/bi_mat";
import { passkeyBat, rpTuMoiTruong } from "@/lib/passkey/cau_hinh";
import * as pk from "@/lib/passkey/xu_ly";
import { mayXacThuc, type Sai } from "./pk1_may_xac_thuc";

const UID = "00000000-0000-0000-0000-000000000009";
const RP = { rpID: "vi-du.test", origin: "https://vi-du.test", ten: "ClubMatch" };

/** Đủ cho xu_ly: giữ lời thách một lần và danh sách khoá; ghi lại mọi lời gọi. */
function csdl(opts: { canBo?: boolean; daXacNhan?: boolean } = {}) {
  const khoa: pk.KhoaLuu[] = [];
  const thach = new Map<string, string>();
  const goi: [string, unknown[]][] = [];
  const ok = (data: unknown = null) => [{ kq: { ok: true, data, errors: [] } }];
  const sql = vi.fn(async (text: string, p: unknown[]) => {
    const ham = /app\.(pk_\w+)/.exec(text)![1];
    goi.push([ham, p]);
    if (ham === "pk_trang_thai") return ok({ can_bo: opts.canBo ?? true, da_xac_nhan: opts.daXacNhan ?? false, so_ma_con: 0, khoa });
    if (ham === "pk_tao_thach") thach.set(p[2] as string, p[3] as string);
    if (ham === "pk_dung_thach") {
      const t = thach.get(p[2] as string);
      thach.delete(p[2] as string);
      return t ? ok(t) : [{ kq: { ok: false, data: null, errors: [{ code: "pk_het_han", params: {} }] } }];
    }
    if (ham === "pk_them_khoa") {
      khoa.push({ id: "k", ten: p[7] as string, loai: p[5] as "dong_bo", tao_luc: "", dung_luc: null,
        credential_id: p[2] as string, public_key: p[3] as string, counter: p[4] as number, transports: [] });
    }
    return ok();
  });
  const c: pk.NguCanh = { uid: UID, email: "gv@vi-du.test", phien: "ab".repeat(32), tokenBam: "cd".repeat(32), sql: sql as never, rp: RP };
  return { c, goi, khoa };
}
const ma = (r: { ok: boolean; errors: { code: string }[] }) => (r.ok ? null : r.errors[0].code);

async function dangKy(c: pk.NguCanh, may = mayXacThuc(), sai: Sai = {}) {
  const o = await pk.batDauDangKy(c);
  return { may, r: await pk.hoanTatDangKy(c, may.dangKy(o.data!, RP.rpID, RP.origin, sai), "Máy thử") };
}

describe("PK1: bằng chứng và mã", () => {
  it("bằng chứng phụ thuộc cả cookie phiên lẫn bí mật máy chủ", () => {
    expect(bangChung("phien-1", "s".repeat(32))).toBe(bangChung("phien-1", "s".repeat(32)));
    expect(bangChung("phien-1", "s".repeat(32))).not.toBe(bangChung("phien-2", "s".repeat(32)));
    expect(bangChung("phien-1", "s".repeat(32))).not.toBe(bangChung("phien-1", "t".repeat(32)));
    expect(Buffer.from(bangChung("x", "s".repeat(32)), "base64url")).toHaveLength(32);
  });
  it("10 mã 80 bit, nhập thường hay hoa, có gạch hay không đều khớp", () => {
    const ds = taoMaDuPhong();
    expect(new Set(ds).size).toBe(10);
    expect(ds.every((m) => /^([0-9A-HJKMNP-TV-Z]{4}-){3}[0-9A-HJKMNP-TV-Z]{4}$/.test(m))).toBe(true);
    expect(chuanMa(` ${ds[0].toLowerCase().replaceAll("-", " ")} `)).toBe(ds[0].replaceAll("-", ""));
    expect(chuanMa("abc")).toBeNull();
    expect(bamMaDuPhong("u1", "X")).not.toBe(bamMaDuPhong("u2", "X"));
    expect(sha256Hex("a")).toHaveLength(64);
  });
});

describe("PK1: biến chung", () => {
  it("chỉ '1' mới bật; RP ID là tên miền của trang", () => {
    for (const v of [undefined, "", "0", "true"]) expect(passkeyBat({ PASSKEY_BAT: v })).toBe(false);
    expect(passkeyBat({ PASSKEY_BAT: "1" })).toBe(true);
    expect(rpTuMoiTruong({ NEXT_PUBLIC_SITE_URL: "https://a.b.test:3000/x" })).toMatchObject({ rpID: "a.b.test", origin: "https://a.b.test:3000" });
  });
});

describe("PK1: đăng ký", () => {
  it("khoá thật được nhận và lưu khoá công khai", async () => {
    const { c, khoa } = csdl();
    const { may, r } = await dangKy(c);
    expect(ma(r)).toBeNull();
    expect(khoa[0]).toMatchObject({ credential_id: may.id, ten: "Máy thử", loai: "thiet_bi" });
  });
  it.each<[string, Sai]>([
    ["sai origin", { origin: "https://ke-gian.test" }],
    ["sai RP ID", { rpID: "ke-gian.test" }],
    ["sai lời thách", { thach: "A".repeat(43) }],
    ["không xác minh người dùng", { khongUV: true }],
  ])("từ chối khi %s", async (_, sai) => {
    const { c, khoa } = csdl();
    expect(ma((await dangKy(c, mayXacThuc(), sai)).r)).toBe("pk_khong_xac_nhan_duoc");
    expect(khoa).toHaveLength(0);
  });
  it("người không phải cán bộ không đăng ký được, đã có khoá thì phải xác nhận trước", async () => {
    expect(ma(await pk.batDauDangKy(csdl({ canBo: false }).c))).toBe("khong_du_quyen");
    const x = csdl();
    await dangKy(x.c);
    expect(ma(await pk.batDauDangKy(x.c))).toBe("pk_can_xac_nhan");
  });
  it("tên khoá trống, quá dài hay chỉ có ký tự ẩn bị từ chối trước khi đụng lời thách", async () => {
    const { c, goi } = csdl();
    for (const t of ["", "   ", "\u200b", "x".repeat(61), 5]) expect(ma(await pk.hoanTatDangKy(c, {} as never, t))).toBe("pk_ten_khoa");
    expect(goi).toHaveLength(0);
  });
});

describe("PK1: xác nhận", () => {
  async function sanSang() {
    const x = csdl();
    const { may } = await dangKy(x.c);
    x.goi.length = 0;
    return { ...x, may };
  }
  const xacNhan = async (x: Awaited<ReturnType<typeof sanSang>>, sai: Sai = {}) => {
    const o = await pk.batDauXacNhan(x.c);
    return pk.hoanTatXacNhan(x.c, x.may.xacNhan(o.data!, RP.rpID, RP.origin, sai));
  };

  it("chữ ký đúng: ghi qua pk_xac_nhan với số đếm cũ và mới", async () => {
    const x = await sanSang();
    expect(ma(await xacNhan(x))).toBeNull();
    expect(x.goi.at(-2)).toEqual(["pk_xac_nhan", [UID, x.c.phien, x.may.id, 0, 1]]);
    expect(x.goi.at(-1)).toEqual(["pk_gan_phien", [UID, x.c.phien, x.c.tokenBam]]);
  });
  it.each<[string, Sai]>([
    ["sai origin", { origin: "https://ke-gian.test" }],
    ["sai RP ID", { rpID: "ke-gian.test" }],
    ["sai lời thách", { thach: "A".repeat(43) }],
    ["không xác minh người dùng", { khongUV: true }],
    ["chữ ký bằng khoá khác", { khoaKhac: true }],
  ])("từ chối khi %s", async (_, sai) => {
    const x = await sanSang();
    expect(ma(await xacNhan(x, sai))).toBe("pk_khong_xac_nhan_duoc");
    expect(x.goi.some(([h]) => h === "pk_xac_nhan")).toBe(false);
  });
  it("số đếm lùi bị từ chối", async () => {
    const x = await sanSang();
    x.khoa[0].counter = 9;
    expect(ma(await xacNhan(x, { dem: 3 }))).toBe("pk_khong_xac_nhan_duoc");
  });
  it("lời thách chỉ dùng một lần, kể cả sau lượt sai", async () => {
    const x = await sanSang();
    const o = await pk.batDauXacNhan(x.c);
    const dung = x.may.xacNhan(o.data!, RP.rpID, RP.origin);
    expect(ma(await pk.hoanTatXacNhan(x.c, dung))).toBeNull();
    expect(ma(await pk.hoanTatXacNhan(x.c, dung))).toBe("pk_het_han");
  });
  it("lỗi CSDL không lộ chi tiết", async () => {
    const c = { ...csdl().c, sql: (async () => { throw new Error("mật khẩu ở đây"); }) as never };
    expect(await pk.docTrangThai(c)).toEqual({ ok: false, data: null, errors: [{ code: "khong_ket_noi", params: {} }] });
  });
});

describe("PK1: biến chung tắt thì không đổi gì", () => {
  it("không có ngữ cảnh, không chạm cookie, token hay CSDL", async () => {
    vi.stubEnv("PASSKEY_BAT", "");
    const { nguCanhPasskey } = await import("@/lib/passkey/phien");
    expect(await nguCanhPasskey()).toBeNull();
    expect(dung.cookie).toBe(0);
    vi.unstubAllEnvs();
  });
});

describe("PK1: đóng phiên ở trang phiên đăng nhập", () => {
  it("bỏ đúng bản ghi của phiên đó, hoặc của mọi phiên khác", async () => {
    const x = csdl();
    await pk.dongPhien(x.c, "token-kia");
    await pk.dongPhienKhac(x.c);
    expect(x.goi).toEqual([["pk_dong_phien", [UID, sha256Hex("token-kia")]], ["pk_dong_phien_khac", [UID, x.c.phien]]]);
  });
});

describe("PK1: đầu vào sai dạng không tới CSDL", () => {
  const XAU = `zzDAUzz'"<>&;/../`;
  it("tên, mã định danh, mã khôi phục và phản hồi passkey bịa", async () => {
    const x = csdl({ daXacNhan: true });
    await pk.doiTen(x.c, XAU, "Máy");
    await pk.goKhoa(x.c, XAU);
    await pk.dungMa(x.c, XAU);
    await pk.hoanTatXacNhan(x.c, { id: XAU } as never);
    await pk.hoanTatDangKy(x.c, { id: XAU } as never, "Máy");
    await pk.doiTen(x.c, UID, "x".repeat(61));
    expect(JSON.stringify(x.goi)).not.toContain("zzDAUzz");
  });
});
