/**
 * AV2 (ASVS 7.4.3, 7.5.1, 7.5.3): thao tác rất nhạy cảm đòi phiên vừa đăng nhập. Mỗi thao tác được gọi thật với phiên cũ, phiên mới
 * và khi không đọc được phiên; đếm lời gọi tới Data API, CSDL và dịch vụ đăng nhập. Không mạng thật.
 */
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));
const U = "11111111-1111-4111-8111-111111111111";
const may = vi.hoisted(() => ({ tuoi: 0 as number | null, goi: [] as string[], cookie: new Map<string, string>(), khoa: 0 }));
vi.mock("next/navigation", () => {
  const redirect = (u: string) => { throw new Error(`CHUYEN ${u}`); };
  return { redirect, permanentRedirect: redirect, notFound: () => redirect("404"), usePathname: () => "/", useRouter: () => ({}), useSearchParams: () => new URLSearchParams() };
});
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (t: string) => (may.cookie.has(t) ? { value: may.cookie.get(t)! } : undefined),
    getAll: () => [{ name: "__Secure-neon-auth.session_token", value: "abc" }],
    set: (t: string, v: string, o?: { maxAge?: number }) => { if (o?.maxAge === 0) may.cookie.delete(t); else may.cookie.set(t, v); },
    delete: (t: string) => { may.cookie.delete(t); },
  }),
  headers: async () => new Headers(),
}));
vi.mock("@/lib/auth/neon", () => ({
  COOKIE_PHIEN: "__Secure-neon-auth.session_token",
  neonAuthEnv: () => ({ baseUrl: "https://a.test/auth" }),
  neonAuth: () => ({ middleware: () => async () => new Response(null), getSession: async () => ({ data: { session: { id: "s" }, user: { id: "u" } } }) }),
}));
vi.mock("@/lib/auth/phien", async () => {
  const { Rest } = await import("../src/lib/db/rest");
  const rest = new Rest({ url: "https://x.test/neondb" }, "t", (async (url: string, i?: RequestInit) => {
    // Đọc để tìm học sinh không tính; chỉ đếm lời gọi làm thay đổi.
    if ((i?.method ?? "GET") !== "GET") may.goi.push(String(url).split("/").pop()!);
    return new Response(JSON.stringify(i?.method === "POST" ? { ok: true, data: {}, errors: [] } : [{ id: "22222222-2222-4222-8222-222222222222" }]));
  }) as never);
  return { layPhien: async () => ({ rest, token: "t", uid: U }), layToken: async () => "t", idNguoiDung: () => U };
});
vi.mock("@/lib/passkey/phien", () => ({ nguCanhPasskey: async () => ({}) }));
vi.mock("@/lib/passkey/xu_ly", () => ({
  docTrangThai: async () => ({ ok: true, data: { khoa: Array.from({ length: may.khoa }, () => ({})) }, errors: [] }),
  batDauDangKy: async () => { may.goi.push("batDauDangKy"); return { ok: true, data: {}, errors: [] }; },
}));

import * as xoa from "../src/app/[locale]/a/[org]/xoa-du-lieu/actions";
import * as tv from "../src/app/[locale]/a/[org]/thanh-vien/actions";
import * as sup from "../src/app/[locale]/super/actions";
import * as ph from "../src/app/[locale]/parent/actions";
import { batDauDangKyAction } from "../src/app/[locale]/passkeys/actions";
import { ganGoogle } from "../src/app/[locale]/vao/gan_actions";
import { GET as quayVe } from "../src/app/api/auth/callback/route";
import { COOKIE_GAN_LOI, COOKIE_GOI_Y_GAN } from "../src/lib/ma_ca_nhan/cookie";
import { PHUT_THAO_TAC, PHUT_VUA_DANG_NHAP } from "../src/lib/auth/phien_mo";
import vie from "../messages/vi.json";
import eng from "../messages/en.json";

const log = vi.spyOn(console, "log").mockImplementation(() => {});
beforeEach(() => {
  may.tuoi = 1; may.goi = []; may.khoa = 0; may.cookie.clear(); log.mockClear();
  vi.stubGlobal("fetch", async (u: string) => {
    if (String(u).includes("/link-social")) { may.goi.push("link-social"); return new Response(JSON.stringify({ url: "https://accounts.google.com/x" })); }
    if (may.tuoi === null) return new Response("{}", { status: 503 });
    return new Response(JSON.stringify({ session: { id: "s", createdAt: new Date(Date.now() - may.tuoi * 60_000).toISOString() } }));
  });
});
const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ locale: "vi", org: "thpt-a", orgId: U, id: U, ly_do: "Theo yêu cầu của gia đình", ...o })) f.set(k, v);
  return f;
};
const den = async (p: Promise<unknown>) => (await p.then(() => "KHONG_CHUYEN", (e: Error) => e.message)).replace("CHUYEN ", "");
const suKien = () => log.mock.calls.map((c) => JSON.parse(String(c[0])) as Record<string, string>).filter((d) => d.su_kien === "xac_thuc_lai");

const THAO_TAC: [string, string, () => Promise<unknown>][] = [
  ["quản trị yêu cầu xoá dữ liệu học sinh", "/a/[org]/xoa-du-lieu", () => xoa.yeuCauXoaAction(form({ ma_hs: "HS1", xac_nhan: "HS1" }))],
  ["phụ huynh yêu cầu xoá dữ liệu của con", "/parent", () => ph.xoaConAction(form({ membership: U, hieu: "1" }))],
  ["tạo mã mời phụ trách câu lạc bộ", "/a/[org]/thanh-vien", () => tv.taoMaAction(form({ vai: "club_staff", luot: "1" }))],
  ["tạo mã mời chủ nhiệm", "/a/[org]/thanh-vien", () => tv.taoMaAction(form({ vai: "homeroom", luot: "1" }))],
  ["đặt tên miền tự duyệt", "/a/[org]/thanh-vien", () => tv.luuTenMienAction(form({ ten_mien: "truong.edu.vn" }))],
  ["đóng phiên của người khác", "/a/[org]/thanh-vien", () => tv.dongPhienAction(form({ ai: "HS1" }))],
  ["đóng phiên cả trường", "/a/[org]/thanh-vien", () => tv.dongPhienAction(form({ ca_truong: "1", hieu: "1" }))],
  ["bật chế độ chỉ đọc", "/super", () => sup.datCheDoAction(form({ bat: "1" }))],
  ["duyệt trường", "/super", () => sup.duyetDonAction(form({}))],
  ["mở khoá khẩn", "/super", () => sup.moKhoaAction(form({ org: U }))],
];

describe("AV2: thao tác rất nhạy cảm cần phiên còn mới (ASVS 7.5.3)", () => {
  it.each(THAO_TAC)("%s", async (_ten, duong, lam) => {
    may.tuoi = PHUT_THAO_TAC + 1;
    expect(await den(lam())).toContain("loi=can_dang_nhap_lai");
    expect(may.goi).toEqual([]);
    expect(suKien()).toMatchObject([{ ket_qua: "tu_choi", ly_do: "phien_cu", duong }]);
    // Không đọc được phiên: từ chối, không bảo người dùng đăng nhập lại vô ích.
    may.tuoi = null;
    expect(await den(lam())).toContain("loi=khong_ket_noi");
    expect(may.goi).toEqual([]);
    may.tuoi = PHUT_THAO_TAC - 1;
    expect(await den(lam())).not.toContain("can_dang_nhap_lai");
    expect(may.goi).toHaveLength(1);
  });

  it("mã mời cho học sinh, và việc siết lại (huỷ yêu cầu xoá, đóng mở khoá, từ chối đơn), không cần đăng nhập lại", async () => {
    may.tuoi = 5000;
    for (const lam of [() => tv.taoMaAction(form({ vai: "student", luot: "30" })), () => xoa.huyYeuCauXoaAction(form({})), () => sup.dongMoKhoaAction(form({})), () => sup.tuChoiDonAction(form({}))]) {
      may.goi = [];
      expect(await den(lam())).not.toContain("can_dang_nhap_lai");
      expect(may.goi).toHaveLength(1);
    }
  });

  it("tài liệu nêu đúng số phút và đủ nhóm thao tác", () => {
    const d = readFileSync("../docs/bao_mat/PHAN_QUYEN.md", "utf8");
    expect(d).toContain(`quá ${PHUT_THAO_TAC} phút từ lúc đăng nhập`);
    expect(d).toContain(`quá ${PHUT_VUA_DANG_NHAP} phút từ lúc đăng nhập`);
    expect(d).toContain("## Thao tác rất nhạy cảm (ASVS 7.5.3)");
  });
});

describe("AV2: đổi cách đăng nhập (ASVS 7.5.1, 7.4.3)", () => {
  const gan = () => den(ganGoogle(form({ ve: "/s/thpt-a" })));

  it("gắn Google: phiên cũ thì không gọi dịch vụ, gợi ý còn lại kèm lời giải thích", async () => {
    may.tuoi = PHUT_VUA_DANG_NHAP + 1;
    expect(await gan()).toBe("/s/thpt-a");
    expect(may.goi).toEqual([]);
    expect([may.cookie.get(COOKIE_GOI_Y_GAN), may.cookie.get(COOKIE_GAN_LOI)]).toEqual(["1", "gan_can_dang_nhap_lai"]);
    may.tuoi = null;
    await gan();
    expect([may.goi, may.cookie.get(COOKIE_GAN_LOI)]).toEqual([[], "gan_that_bai"]);
  });

  it("gắn xong thì mời xem các phiên khác; đăng nhập Google thường và gắn hỏng thì không", async () => {
    expect(await gan()).toBe("https://accounts.google.com/x");
    expect(may.cookie.get(COOKIE_GOI_Y_GAN)).toBe("cho");
    const ve = async (cookie: string, them = "") =>
      (await quayVe(new NextRequest(`https://site/api/auth/callback?cach=google&next=%2Fs%2Fthpt-a${them}`, { headers: { cookie } }))).cookies.get(COOKIE_GOI_Y_GAN)?.value;
    expect(await ve(`${COOKIE_GOI_Y_GAN}=cho`)).toBe("xong");
    expect(await ve(`${COOKIE_GOI_Y_GAN}=cho`, "&error=unable_to_link_account")).toBe("1");
    expect(await ve("a=b")).toBeUndefined();
  });

  it("passkey đầu tiên cần phiên vừa đăng nhập; đã có khoá thì phiên phải được xác nhận (xu_ly.ts)", async () => {
    may.tuoi = PHUT_VUA_DANG_NHAP + 1;
    expect((await batDauDangKyAction()).errors[0]?.code).toBe("can_dang_nhap_lai");
    expect(may.goi).toEqual([]);
    may.khoa = 1;
    expect((await batDauDangKyAction()).ok).toBe(true);
    may.khoa = 0; may.tuoi = 1;
    expect((await batDauDangKyAction()).ok).toBe(true);
  });

  it("mọi mã lỗi mới có câu ở cả hai ngôn ngữ", () => {
    for (const m of [vie, eng]) {
      expect(m.hocKy.loi.can_dang_nhap_lai).toContain("{phut}");
      for (const c of [m.hocKy.loi.gan_can_dang_nhap_lai, m.passkey.loi.can_dang_nhap_lai]) expect(c).toContain(String(PHUT_VUA_DANG_NHAP));
      for (const c of [m.hocKy.toiDangXuat, m.ganTaiKhoan.daGan, m.ganTaiKhoan.xemPhien, m.passkey.daDoi]) expect(c).toBeTruthy();
    }
  });
});
