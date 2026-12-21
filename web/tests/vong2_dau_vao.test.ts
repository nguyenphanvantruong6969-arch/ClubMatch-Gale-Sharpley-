import { describe, expect, it } from "vitest";
import type { NguonXuat } from "../src/lib/hoc_ky/du_lieu";
import { chonDongGhi, dungNguonVong2 } from "../src/lib/phan_bo/vong2_dau_vao";
import type { DongGhi } from "../src/lib/phan_bo/ket_qua";

const clb = (id: string, type: "FREE" | "LIMITED" | "SELECTIVE", capacity: number | null) =>
  ({ id, term_id: "t", day_id: "d", name: id, description: null, type, capacity, room_capacity: null, min_members: null, max_groups: null, approved: true, setup_answers: {} }) as never;
const nguon = {
  buoi: [{ id: "d", term_id: "t", label: "T2", weekday: 1 }],
  clb: [clb("F", "FREE", null), clb("A", "LIMITED", 5), clb("B", "LIMITED", 3), clb("C", "LIMITED", 4)],
  hocSinh: [{ id: "m1", user_id: "u1", student_code: "S1", class_name: "10A" }, { id: "m2", user_id: "u2", student_code: "S2", class_name: "10A" }],
  ten: new Map(), phieu: [{ id: "r1", membership_id: "m1" }, { id: "r2", membership_id: "m2" }],
  nguyenVong: [{ registration_id: "r1", day_id: "d", club_id: "A", rank: 1 }, { registration_id: "r2", day_id: "d", club_id: "A", rank: 1 }],
  huyChuong: [{ registration_id: "r2", club_id: "B", medal: "GOLD", is_default: false }, { registration_id: "r2", club_id: "A", medal: "SILVER", is_default: true }],
} as unknown as NguonXuat;
const dv = {
  chi_tieu: [{ club_id: "B", con_lai: 2 }, { club_id: "C", con_lai: 0 }],
  du_dieu_kien: [{ membership_id: "m2", day_id: "d" }],
  nguyen_vong: [{ membership_id: "m2", day_id: "d", club_id: "B", rank: 1 }],
};

describe("BS2 dungNguonVong2", () => {
  const v2 = dungNguonVong2(nguon, dv);
  it("giữ CLB tự do, CLB giới hạn lấy sức chứa còn lại, bỏ CLB hết chỗ hoặc không còn trong chỉ tiêu", () => {
    expect(v2.clb.map((c) => [c.id, c.capacity])).toEqual([["F", null], ["B", 2]]);
  });
  it("cùng tập học sinh (cùng số bốc thăm khi cùng hạt giống)", () => {
    expect(v2.hocSinh).toBe(nguon.hocSinh);
  });
  it("nguyện vọng = danh sách vòng 2 và không lấy nguyện vọng vòng 1", () => {
    expect(v2.nguyenVong).toEqual([{ registration_id: "v2:m2", day_id: "d", club_id: "B", rank: 1 }]);
  });
  it("huy chương em chọn ở vòng 1 cho đúng CLB được giữ, CLB khác thì bỏ", () => {
    expect(v2.huyChuong).toEqual([{ registration_id: "v2:m2", club_id: "B", medal: "GOLD", is_default: false }]);
  });
  it("kết quả vòng 1 không có chỗ nào trong đầu vào (không có trường nào mang chỗ đã xếp)", () => {
    expect(Object.keys(v2).sort()).toEqual(Object.keys(nguon).sort());
  });
  it("SUA-BS2: danh sách cũ của em không còn đủ điều kiện (đã nhận lời mời C6) không vào động cơ, kể cả huy chương", () => {
    const cu = dungNguonVong2(nguon, {
      ...dv,
      nguyen_vong: [{ membership_id: "m1", day_id: "d", club_id: "B", rank: 1 }, ...dv.nguyen_vong,
                    { membership_id: "m2", day_id: "d2", club_id: "B", rank: 1 }],
    });
    expect(cu.nguyenVong).toEqual([{ registration_id: "v2:m2", day_id: "d", club_id: "B", rank: 1 }]);
    expect(cu.huyChuong.map((h) => h.registration_id)).toEqual(["v2:m2"]);
    expect(cu.hocSinh).toBe(nguon.hocSinh);          // em vẫn ở trong tập học sinh: cùng bộ số bốc thăm
  });
  it("SUA-BS2: không ai đủ điều kiện thì không có nguyện vọng nào", () => {
    expect(dungNguonVong2(nguon, { ...dv, du_dieu_kien: [] }).nguyenVong).toEqual([]);
  });
});

const dong = (o: Partial<DongGhi>): DongGhi => ({ membership_id: "m2", day_id: "d", club_id: null, rank: null, tier: "general", round: 1, lottery_no: 4, reason: "x", lines: [], ...o });
const dvGhi = {
  du_dieu_kien: [{ membership_id: "m2", day_id: "d" }],
  nguyen_vong: [{ membership_id: "m2", day_id: "d", club_id: "B", rank: 1 }],
  so_boc_tham: [{ membership_id: "m2", lottery_no: 4 }],
};

describe("BS2 chonDongGhi", () => {
  it("giữ em xếp vào CLB trong danh sách đúng hạng", () => {
    const r = chonDongGhi([dong({ club_id: "B", rank: 1 }), dong({ membership_id: "m1" })], dvGhi);
    expect(r).toMatchObject({ ok: true });
    if (r.ok) expect(r.rows).toHaveLength(1);
    if (r.ok) expect(r.rows[0].club_id).toBe("B");
  });
  it("CLB tự do ngoài nguyện vọng ghi là chưa xếp", () => {
    const r = chonDongGhi([dong({ club_id: "F", rank: null })], dvGhi);
    expect(r.ok && r.rows[0]).toMatchObject({ club_id: null, rank: null, reason: "" });
  });
  it("sai hạng thì chưa xếp (không tin hạng lạ)", () => {
    const r = chonDongGhi([dong({ club_id: "B", rank: 3 })], dvGhi);
    expect(r.ok && r.rows[0].club_id).toBeNull();
  });
  it("số bốc thăm lệch vòng 1 thì từ chối cả lần", () => {
    expect(chonDongGhi([dong({ club_id: "B", rank: 1, lottery_no: 9 })], dvGhi)).toEqual({ ok: false, code: "vong_2_stb_lech" });
    expect(chonDongGhi([dong({ lottery_no: null })], dvGhi)).toEqual({ ok: false, code: "vong_2_stb_lech" });
  });
  it("thiếu dòng của em đủ điều kiện thì từ chối", () => {
    expect(chonDongGhi([], dvGhi)).toEqual({ ok: false, code: "du_lieu_sai" });
  });
});
