import { describe, expect, it } from "vitest";
import type { NguonXuat } from "../src/lib/hoc_ky/du_lieu";
import { ghepDauVaoXuat } from "../src/lib/hoc_ky/du_lieu";
import { dungBanMau } from "../src/lib/hoc_ky/xuat_so_nhap";
import type { DongGhi } from "../src/lib/phan_bo/ket_qua";
import { chanDoiClb, dungNguonVong2, type DauVaoDoiClb } from "../src/lib/phan_bo/vong2_dau_vao";
import { GIAI_DOAN_DOI_CLB, gomDanhSach, laPhamVi, TOI_DA_DOI_CLB, tranTuForm } from "../src/lib/phan_bo/vong2";

/** T1-5 "Cơ hội thứ hai" (doi_clb): bước chặn sau động cơ và đầu vào động cơ. Dữ liệu MÔ PHỎNG. */
const dong = (ms: string, club: string | null, lottery: number, o: Partial<DongGhi> = {}): DongGhi =>
  ({ membership_id: ms, day_id: "d", club_id: club, rank: club ? 1 : null, tier: "regular", round: 1, lottery_no: lottery, reason: "x", lines: [], ...o });

const dv = (tran: number | null, minA: number | null = null): Pick<DauVaoDoiClb, "du_dieu_kien" | "chi_tieu" | "tran_roi_clb"> => ({
  tran_roi_clb: tran,
  chi_tieu: [
    { club_id: "A", con_lai: 0, loai: "LIMITED", dang_giu: 5, min_members: minA },
    { club_id: "B", con_lai: 3, loai: "LIMITED", dang_giu: 1, min_members: null },
    { club_id: "F", con_lai: null, loai: "FREE", dang_giu: 4, min_members: null },
  ],
  du_dieu_kien: [
    { membership_id: "m1", day_id: "d", club_id: "A" }, { membership_id: "m2", day_id: "d", club_id: "A" },
    { membership_id: "m3", day_id: "d", club_id: "A" }, { membership_id: "m4", day_id: "d", club_id: "F" },
    { membership_id: "m5", day_id: "d", club_id: null },
  ],
});

describe("T1-5 chanDoiClb (trần rời CLB, min_members)", () => {
  const rows = [dong("m3", "B", 9), dong("m1", "B", 2), dong("m2", "F", 5), dong("m4", "B", 1), dong("m5", "B", 3)];
  it("không trần, không min_members: không ai bị chặn", () => {
    const k = chanDoiClb(rows, dv(null));
    expect(k.biChan).toBe(0);
    expect(k.rows.map((r) => r.club_id)).toEqual(["B", "B", "F", "B", "B"]);
    expect(k.rows.every((r) => r.chan === false)).toBe(true);
  });
  it("trần 1 người rời mỗi CLB: giữ em có số bốc thăm nhỏ nhất, chặn phần còn lại (tất định, không phụ thuộc thứ tự dòng)", () => {
    const k = chanDoiClb(rows, dv(1));
    expect(k.biChan).toBe(2);
    expect(Object.fromEntries(k.rows.map((r) => [r.membership_id, r.club_id]))).toEqual({ m1: "B", m2: null, m3: null, m4: "B", m5: "B" });
    const dao = chanDoiClb([...rows].reverse(), dv(1));
    expect(Object.fromEntries(dao.rows.map((r) => [r.membership_id, r.club_id]))).toEqual({ m1: "B", m2: null, m3: null, m4: "B", m5: "B" });
  });
  it("em bị chặn ở lại chỗ cũ: không hạng, không lý do, có cờ chan", () => {
    const r = chanDoiClb(rows, dv(1)).rows.find((x) => x.membership_id === "m3");
    expect(r).toMatchObject({ club_id: null, rank: null, reason: "", chan: true, lottery_no: 9 });
  });
  it("min_members của CLB cũ: A có 5 người, tối thiểu 4 -> chỉ 1 em được rời", () => {
    const k = chanDoiClb(rows, dv(null, 4));
    expect(Object.fromEntries(k.rows.map((r) => [r.membership_id, r.club_id]))).toEqual({ m1: "B", m2: null, m3: null, m4: "B", m5: "B" });
  });
  it("em bị nhả do vắng (không có CLB cũ) không bị trần nào chặn", () => {
    expect(chanDoiClb([dong("m5", "B", 3)], dv(1, 5)).biChan).toBe(0);
  });
  it("em ở lại (động cơ không xếp) không tính vào số rời", () => {
    const k = chanDoiClb([dong("m1", null, 1), dong("m2", "B", 2)], dv(1));
    expect(k.biChan).toBe(0);
    expect(k.rows.map((r) => r.club_id)).toEqual([null, "B"]);
  });
});

const clb = (id: string, type: "FREE" | "LIMITED" | "SELECTIVE", capacity: number | null) =>
  ({ id, term_id: "t", day_id: "d", name: id, description: null, type, capacity, room_capacity: null, min_members: null, max_groups: null, approved: true, setup_answers: {} }) as never;
const nguon = {
  buoi: [{ id: "d", term_id: "t", label: "T2", weekday: 1 }],
  clb: [clb("F", "FREE", null), clb("A", "LIMITED", 5), clb("B", "LIMITED", 3)],
  hocSinh: [{ id: "m1", user_id: "u1", student_code: "S1", class_name: "10A" }, { id: "m2", user_id: "u2", student_code: "S2", class_name: "10A" }],
  ten: new Map(), phieu: [{ id: "r1", membership_id: "m1" }, { id: "r2", membership_id: "m2" }],
  nguyenVong: [{ registration_id: "r1", day_id: "d", club_id: "A", rank: 1 }, { registration_id: "r2", day_id: "d", club_id: "A", rank: 1 }],
  huyChuong: [], diem: new Map(),
} as unknown as NguonXuat;

describe("T1-5 đầu vào động cơ doi_clb", () => {
  const v2 = dungNguonVong2(nguon, {
    chi_tieu: [{ club_id: "F", con_lai: null }, { club_id: "A", con_lai: 0 }, { club_id: "B", con_lai: 2 }],
    nguyen_vong: [{ membership_id: "m1", day_id: "d", club_id: "B", rank: 1 }, { membership_id: "m1", day_id: "d", club_id: "F", rank: 2 }],
    du_dieu_kien: [{ membership_id: "m1", day_id: "d" }],
  });
  it("CLB tự do giữ nguyên (không giới hạn), CLB đóng (chỗ dư 0) bị bỏ, CLB giới hạn = chỗ dư", () => {
    expect(v2.clb.map((c) => [c.id, c.capacity])).toEqual([["F", null], ["B", 2]]);
  });
  it("chỉ người xin có danh sách; người không xin không giành chỗ", () => {
    expect(v2.nguyenVong.map((v) => v.registration_id)).toEqual(["v2:m1", "v2:m1"]);
  });
  it("đầu vào kiosk cùng dạng với vòng chính: không có trường suất dự trữ hay kết quả cũ (dự trữ như vòng chính trên web: không có)", () => {
    const chinh = dungBanMau(ghepDauVaoXuat(nguon));
    const doi = dungBanMau(ghepDauVaoXuat(v2));
    expect(Object.keys(doi).sort()).toEqual(Object.keys(chinh).sort());
    expect(Object.keys(doi.clb[0]).sort()).toEqual(Object.keys(chinh.clb[0]).sort());
    expect(doi.hocSinh.map((h) => h.ma)).toEqual(chinh.hocSinh.map((h) => h.ma));
  });
  it("phạm vi và giai đoạn", () => {
    expect(laPhamVi("doi_clb") && laPhamVi("chua_co_cho") && !laPhamVi("x")).toBe(true);
    expect(GIAI_DOAN_DOI_CLB).toEqual(["MONITORING"]);
  });
});

describe("T1-5 biểu mẫu", () => {
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
  it("danh sách doi_clb không giới hạn 5 (tới trần 100 của SQL)", () => {
    const ds = Array.from({ length: 12 }, (_, i) => id(i + 1));
    expect(gomDanhSach(ds, UUID)).toBeNull();
    expect(gomDanhSach(ds, UUID, TOI_DA_DOI_CLB)).toEqual(ds);
    expect(gomDanhSach(Array.from({ length: TOI_DA_DOI_CLB + 1 }, (_, i) => id(i + 1)), UUID, TOI_DA_DOI_CLB)).toBeNull();
  });
  it("trần rời CLB: trống = không trần; số nguyên dương; còn lại là sai", () => {
    expect(tranTuForm("")).toBeNull();
    expect(tranTuForm(" 3 ")).toBe(3);
    expect(tranTuForm("0")).toBe("sai");
    expect(tranTuForm("-1")).toBe("sai");
    expect(tranTuForm("2.5")).toBe("sai");
    expect(tranTuForm("abc")).toBe("sai");
  });
});
