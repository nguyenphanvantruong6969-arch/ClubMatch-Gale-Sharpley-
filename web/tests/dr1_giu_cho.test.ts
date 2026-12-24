import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { docChiTiet, docNguonXuat, ghepDauVaoXuat, tinhTrangNhom, type HocKy, type NguonXuat } from "../src/lib/hoc_ky/du_lieu";
import { dungBanMau } from "../src/lib/hoc_ky/xuat_so_nhap";
import { Rest } from "../src/lib/db/rest";
import { bamDauVao } from "../src/lib/phan_bo/ket_qua";
import { dungNguonVong2 } from "../src/lib/phan_bo/vong2_dau_vao";
import { tenClbTrongLoi } from "../src/lib/phan_bo/chay";
import { boKhoiNhom } from "../src/app/[locale]/a/[org]/hoc-ky/actions";

const kich = vi.hoisted(() => ({ xoa: [] as string[][] }));
vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ redirect: (u: string) => { throw new Error(u); } }));
vi.mock("../src/lib/auth/phien", () => ({ layPhien: async () => ({ uid: "u", token: "t", rest: {
  delete: async (b: string, q: string) => { kich.xoa.push([b, q]); return { ok: true, data: [], errors: [] }; },
} }) }));

const DUONG = (t: string) => new URL(`./fixtures/${t}`, import.meta.url);
const tho = JSON.parse(readFileSync(DUONG("dr1_giu_cho.nguon.json"), "utf-8"));
const nguon = (): NguonXuat => ({ ...structuredClone(tho), ten: new Map(tho.ten), diem: new Map(tho.diem), diemDat: new Map(tho.diemDat) });
const dung = (n: NguonXuat) => dungBanMau(ghepDauVaoXuat(n));

describe("DR1 giữ chỗ: dữ liệu đưa cho động cơ", () => {
  it("JSON do TS dựng trùng tệp mà test Python đưa thẳng vào động cơ", () => {
    // Đặt DR1_GHI=1 để sinh lại tệp sau khi đổi hàm dựng.
    if (process.env.DR1_GHI) writeFileSync(DUONG("dr1_giu_cho.json"), JSON.stringify(dung(nguon()), null, 1) + "\n");
    expect(dung(nguon())).toEqual(JSON.parse(readFileSync(DUONG("dr1_giu_cho.json"), "utf-8")));
  });

  it("chỉ lấy học sinh đang học và CLB không phải Tự do, đã sắp và bỏ trùng", () => {
    expect(dung(nguon()).giuCho).toEqual([
      { clb: "CLB002", hs: "HS02" },
      { clb: "CLB002", hs: "HS07" },
      { clb: "CLB003", hs: "HS05" },
    ]);
  });

  it("chưa liên kết nhóm nào: JSON không có khoá giuCho, cùng từng byte và cùng băm đầu vào như trước", () => {
    const khong = { ...nguon(), giuCho: undefined };
    const cu = dung(khong);
    expect("giuCho" in cu).toBe(false);
    for (const giuCho of [[], [{ club_id: "f", membership_id: "m1" }], [{ club_id: "r", membership_id: "m99" }]]) {
      const n = dung({ ...nguon(), giuCho });
      expect(JSON.stringify(n)).toBe(JSON.stringify(cu));
      expect(bamDauVao(n)).toBe(bamDauVao(cu));
    }
    expect(bamDauVao(dung(nguon()))).not.toBe(bamDauVao(cu));
  });

  it("vòng 2 và đổi CLB bỏ chỗ giữ (như trước)", () => {
    const v2 = dungNguonVong2(nguon(), {
      chi_tieu: [{ club_id: "r", con_lai: 1 }],
      du_dieu_kien: [{ membership_id: "m1", day_id: "d1" }],
      nguyen_vong: [{ membership_id: "m1", day_id: "d1", club_id: "r", rank: 1 }],
    });
    expect("giuCho" in dung(v2)).toBe(false);
  });
});

describe("DR1 docNguonXuat đọc liên kết và thành viên", () => {
  const hocKy = { id: "t", org_id: "o" } as HocKy;
  const rest = (nhom: unknown[], tv: unknown[], goi: string[] = []) =>
    new Rest({ url: "https://x.test/neondb" }, "a.b.c", (async (u: unknown) => {
      const url = String(u);
      goi.push(url);
      const body = url.includes("/reserve_group?") ? nhom : url.includes("/reserve_member?") ? tv : url.includes("/rpc/") ? { ok: true } : [];
      return new Response(JSON.stringify(body));
    }) as never);

  it("ghép thành viên của các nhóm đã liên kết thành cặp (CLB, học sinh)", async () => {
    const r = await docNguonXuat(rest([{ id: "g1", club_id: "r" }], [{ group_id: "g1", membership_id: "m2" }, { group_id: "g0", membership_id: "m3" }]), hocKy);
    expect(r.data?.giuCho).toEqual([{ club_id: "r", membership_id: "m2" }]);
  });

  it("không nhóm nào liên kết: không đọc bảng thành viên", async () => {
    const goi: string[] = [];
    const r = await docNguonXuat(rest([], [], goi), hocKy);
    expect(r.data?.giuCho).toEqual([]);
    expect(goi.some((u) => u.includes("/reserve_group?") && u.includes("club_id=not.is.null"))).toBe(true);
    expect(goi.some((u) => u.includes("/reserve_member?"))).toBe(false);
  });
});

describe("DR1 lỗi giữ quá số chỗ", () => {
  it("đổi mã CLB trong lỗi thành tên CLB, lỗi khác giữ nguyên", () => {
    const e = tenClbTrongLoi([
      { code: "fa_giu_cho_vuot_suc_chua", params: { club_id: "CLB002", n: 3, suc_chua: 2 } },
      { code: "khac", params: { club_id: "CLB002" } },
    ], nguon());
    expect(e[0].params).toMatchObject({ clb: "Robot", n: 3, suc_chua: 2 });
    expect(e[1].params).toEqual({ club_id: "CLB002" });
  });
});

describe("DR1 màn quản trị: trạng thái của một nhóm", () => {
  const clb = nguon().clb;
  it("chưa gắn CLB thì chưa giữ chỗ", () => {
    expect(tinhTrangNhom({ club_id: null }, 3, clb)).toEqual({ loai: "chua_gan" });
  });
  it("nhiều thành viên hơn số chỗ thì cảnh báo kèm số chỗ", () => {
    expect(tinhTrangNhom({ club_id: "r" }, 3, clb)).toEqual({ loai: "nhieu_hon_cho", clb: "Robot", cho: 2 });
    expect(tinhTrangNhom({ club_id: "r" }, 2, clb)).toEqual({ loai: "giu", clb: "Robot", cho: 2 });
  });
  it("CLB đã đổi sang Tự do thì nhóm không giữ chỗ", () => {
    expect(tinhTrangNhom({ club_id: "f" }, 1, clb)).toEqual({ loai: "chua_gan" });
  });
});

describe("DR1 bớt một thành viên khỏi nhóm", () => {
  const NHOM = "11111111-1111-4111-8111-111111111111";
  const MS = "22222222-2222-4222-8222-222222222222";
  const TERM = "33333333-3333-4333-8333-333333333333";
  const form = (o: Record<string, string>) => {
    const f = new FormData();
    for (const [k, v] of Object.entries({ locale: "vi", org: "thpt-mau", term: TERM, ...o })) f.set(k, v);
    return f;
  };
  it("xoá đúng một dòng của đúng nhóm, đúng học kỳ", async () => {
    kich.xoa = [];
    await expect(boKhoiNhom(form({ nhom: NHOM, ms: MS }))).rejects.toThrow(/ok=daBotKhoiNhom/);
    expect(kich.xoa).toEqual([["reserve_member", `group_id=eq.${NHOM}&membership_id=eq.${MS}&term_id=eq.${TERM}`]]);
  });
  it("mã sai thì không gửi lệnh xoá", async () => {
    kich.xoa = [];
    await expect(boKhoiNhom(form({ nhom: NHOM, ms: "x" }))).rejects.toThrow(/loi=khong_tim_thay/);
    expect(kich.xoa).toEqual([]);
  });
  it("docChiTiet kèm mã học sinh của từng thành viên", async () => {
    const rest = new Rest({ url: "https://x.test/neondb" }, "a.b.c", (async (u: unknown) => {
      const url = String(u);
      const body = url.includes("/reserve_group?") ? [{ id: "g1", term_id: "t", name: "N", club_id: null }]
        : url.includes("/reserve_member?") ? [{ group_id: "g1", membership_id: "m2" }, { group_id: "g1", membership_id: "m1" }]
          : url.includes("/membership?") && url.includes("role=eq.student") ? [{ id: "m1", student_code: "HS01", status: "active" }, { id: "m2", student_code: "HS02", status: "left" }]
            : [];
      return new Response(JSON.stringify(body));
    }) as never);
    const r = await docChiTiet(rest, { id: "t", org_id: "o" } as HocKy);
    expect(r.data?.thanhVienNhom).toEqual({ g1: [{ id: "m1", ma: "HS01" }, { id: "m2", ma: "HS02" }] });
    expect(r.data?.soThanhVienNhom).toEqual({ g1: 2 });
    expect(r.data?.soHocSinhActive).toBe(1);
  });
});
