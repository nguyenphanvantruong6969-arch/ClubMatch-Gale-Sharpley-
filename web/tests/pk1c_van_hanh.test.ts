/** PK1 lô 3: mã đăng ký, đặt lại, mức áp dụng, thư báo. CSDL giả lập ở đây; hàm SQL thật có tests/test_pk1c_van_hanh.py. */
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, getAll: () => [] }) }));
vi.mock("@neon/auth/next/server", () => ({ createNeonAuth: () => ({}) }));
const moi = vi.hoisted(() => ({ nguCanh: null as unknown, cu: null as unknown }));
vi.mock("@/lib/passkey/phien", () => ({ nguCanhPasskey: async () => moi.nguCanh, nguCanhXacNhan: async () => moi.nguCanh }));
vi.mock("@/lib/auth/vua_dang_nhap", () => ({ chanPhienCu: async () => moi.cu }));

import { capMaDangKyAction, doiMucAction } from "@/app/[locale]/a/[org]/passkey/actions";
import { nhapMaDangKyAction } from "@/app/[locale]/confirm/actions";
import { LOAI_BIET } from "@/lib/thong_bao/du_lieu";
import { noiDungThu, type ThuCanGui } from "@/lib/thong_bao/email";
import { chiaNhom } from "@/lib/thong_bao/nhom";
import { bamMaDuPhong, chuanMa } from "@/lib/passkey/bi_mat";
import en from "../messages/en.json";
import viMsg from "../messages/vi.json";

const TOI = "00000000-0000-4000-8000-000000000001";
const NGUOI = "00000000-0000-4000-8000-00000000000a";
const ORG = "00000000-0000-4000-8000-000000000002";
let goi: [string, unknown[]][];
let tra: unknown;
let log: string[];
beforeEach(() => {
  goi = [];
  tra = { ok: true, data: null, errors: [] };
  moi.cu = null;
  moi.nguCanh = {
    uid: TOI, email: "", phien: "ab".repeat(32), tokenBam: "cd".repeat(32), rp: { rpID: "x", origin: "https://x", ten: "x" },
    sql: async (q: string, p: unknown[]) => { goi.push([/app\.(pk_\w+)/.exec(q)![1], p]); return [{ kq: tra }]; },
  };
  log = [];
  vi.spyOn(console, "log").mockImplementation((x) => { log.push(String(x)); });
});

describe("cấp mã đăng ký và đặt lại", () => {
  it("trả mã một lần; CSDL chỉ nhận băm gắn với NGƯỜI NHẬN; mã không vào nhật ký", async () => {
    const r = await capMaDangKyAction(ORG, NGUOI.toUpperCase(), false);
    expect(r.data).toMatch(/^([0-9A-HJKMNP-TV-Z]{4}-){3}[0-9A-HJKMNP-TV-Z]{4}$/);
    const [ham, p] = goi[0];
    expect(ham).toBe("pk_cap_ma");
    expect(p.slice(0, 3)).toEqual([TOI, "ab".repeat(32), ORG]);
    expect(p[4]).toBe(bamMaDuPhong(NGUOI, chuanMa(r.data!)!));
    expect(p[5]).toBe(false);
    expect(JSON.stringify(goi)).not.toContain(chuanMa(r.data!)!);
    expect(log.join()).not.toContain(r.data!);
    expect(JSON.parse(log[0])).toMatchObject({ su_kien: "cap_ma_passkey", ket_qua: "thanh_cong", uid: TOI, duong: "/a/[org]/passkey" });
  });
  it("CSDL từ chối thì không trả mã và ghi là từ chối", async () => {
    tra = { ok: false, data: null, errors: [{ code: "pk_ngoai_truong", params: {} }] };
    const r = await capMaDangKyAction(ORG, NGUOI, true);
    expect(r).toMatchObject({ ok: false, data: null });
    expect(JSON.parse(log[0])).toMatchObject({ su_kien: "dat_lai_passkey", ket_qua: "tu_choi", ly_do: "pk_ngoai_truong" });
  });
  it("phiên đăng nhập đã cũ, chưa đăng nhập hoặc đầu vào sai dạng thì không gọi CSDL", async () => {
    moi.cu = { code: "can_dang_nhap_lai", params: { phut: 60 } };
    expect((await capMaDangKyAction(ORG, NGUOI, true)).errors[0].code).toBe("can_dang_nhap_lai");
    expect((await doiMucAction(ORG, "can_bo")).errors[0].code).toBe("can_dang_nhap_lai");
    moi.cu = null;
    expect((await capMaDangKyAction("x", NGUOI, true)).errors[0].code).toBe("du_lieu_sai");
    expect((await capMaDangKyAction(ORG, "x", true)).errors[0].code).toBe("du_lieu_sai");
    expect((await doiMucAction(ORG, "tat_ca")).errors[0].code).toBe("du_lieu_sai");
    moi.nguCanh = null;
    expect((await doiMucAction(ORG, "can_bo")).errors[0].code).toBe("khong_dang_nhap");
    expect(goi).toEqual([]);
  });
});

it("mức áp dụng: chưa ai, quản trị, quản trị và giáo viên", async () => {
  for (const m of ["tat", "quan_tri", "can_bo"]) await doiMucAction(ORG, m);
  expect(goi.map(([, p]) => p.slice(3))).toEqual([[false, "can_bo"], [true, "quan_tri"], [true, "can_bo"]]);
});

it("nhập mã đăng ký: băm theo chính người nhập; mã sai dạng vẫn tính một lần thử", async () => {
  await nhapMaDangKyAction("abcd-efgh-jkmn-pqrs");
  await nhapMaDangKyAction("ngắn");
  expect(goi.map(([h, p]) => [h, p[2]])).toEqual([
    ["pk_dung_ma_dang_ky", bamMaDuPhong(TOI, "ABCDEFGHJKMNPQRS")], ["pk_dung_ma_dang_ky", "00".repeat(32)],
  ]);
});

describe("thông báo và thư khi passkey thay đổi", () => {
  const sql = readFileSync("neon/migrations/20261231110000_pk1c_van_hanh.sql", "utf8");
  const loai = [.../v_loai constant text\[\] := array\[([^\]]+)\]/.exec(sql)![1].matchAll(/'(\w+)'/g)].map((m) => m[1]);
  it("mọi loại SQL gửi đều có câu trong ứng dụng, có thư riêng và nằm ở nhóm quan trọng", () => {
    expect(loai).toHaveLength(5);
    const tieuDe = new Set<string>();
    for (const k of loai) {
      expect(LOAI_BIET).toContain(k);
      for (const m of [viMsg, en]) expect((m.thongBao.loai as Record<string, unknown>)[k]).toBeTruthy();
      const t = noiDungThu({ kind: k, email: "a@b.vn", ten: "<b>X</b>", closes_at: null, term_name: null, org_name: null, org_slug: null } as ThuCanGui, "https://site");
      expect(t.html).not.toContain("<b>");
      expect(t.van).toContain("https://site/passkey");
      tieuDe.add(t.tieuDe);
      expect(chiaNhom([{ kind: k, read_at: null, created_at: new Date().toISOString() }], Date.now())[0].nhom).toBe("quanTrong");
    }
    expect(tieuDe.size).toBe(5);
  });
});
