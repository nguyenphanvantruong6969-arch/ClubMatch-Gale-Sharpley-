import { describe, expect, it } from "vitest";
import { bamDauVao, banDoTuNguon, coTheXep, ghepKetQua, soDoiCho, type KetQuaDongCo } from "@/lib/phan_bo/ket_qua";

const nguon = {
  buoi: [{ id: "d-t2", term_id: "t", label: "T2", weekday: 1 }, { id: "d-t3", term_id: "t", label: "T3", weekday: 2 }],
  clb: [
    { id: "c-robot", day_id: "d-t2", name: "Robot" }, { id: "c-tudo", day_id: "d-t2", name: "Tự do" }, { id: "c-co", day_id: "d-t3", name: "Cờ" },
  ],
  hocSinh: [{ id: "m-1", student_code: "H1" }, { id: "m-2", student_code: null }],
} as unknown as Parameters<typeof banDoTuNguon>[0];

const bd = banDoTuNguon(nguon);

describe("C1 banDoTuNguon", () => {
  it("đổi mã động cơ về id web: mã HS (hoặc id khi thiếu mã), nhãn buổi, CLB001... theo (buổi, tên)", () => {
    expect([...bd.hs]).toEqual([["H1", "m-1"], ["m-2", "m-2"]]);
    expect(bd.ngay.get("T3")).toBe("d-t3");
    expect([...bd.clb]).toEqual([["CLB001", "c-robot"], ["CLB002", "c-tudo"], ["CLB003", "c-co"]]);
  });
});

const kq: KetQuaDongCo = {
  seed: 7, run_id: 1, sha256: "f".repeat(64),
  rows: [["H1", "T2", "CLB001", "regular", 1, 1], ["m-2", "T2", "CLB002", "regular", null, 2], ["H1", "T3", "CLB003", "regular", 2, 1]],
  stb: [["H1", 12], ["m-2", 4]],
  ly_do: [
    { student_id: "m-2", buoi: "T2", club_id: "CLB001", rank: 1, outcome: "REJECTED", reason: "LOTTERY", waitlist_pos: 3, cau: "Bốc thăm chưa trúng." },
    { student_id: "m-2", buoi: "T2", club_id: "CLB002", rank: null, outcome: "FALLBACK", reason: "HET_NGUYEN_VONG", waitlist_pos: null, cau: "Xếp vào Tự do." },
  ],
};

describe("C1 ghepKetQua", () => {
  it("DT7: động cơ trả mã buổi chuẩn thì đổi về nhãn gốc; không có bảng đổi thì từ chối như cũ", () => {
    const doi = <T extends { buoi: string }>(x: T) => ({ ...x, buoi: x.buoi.replace("T", "thu_") });
    const chuan: KetQuaDongCo = { ...kq, rows: kq.rows.map((r) => [r[0], r[1].replace("T", "thu_"), r[2], r[3], r[4], r[5]]), ly_do: kq.ly_do.map(doi) };
    expect(ghepKetQua({ ...chuan, nhan_buoi: { thu_2: "T2", thu_3: "T3" } }, bd)).toEqual(ghepKetQua(kq, bd));
    expect(ghepKetQua(chuan, bd)).toEqual({ ok: false, code: "du_lieu_sai" });
  });
  it("mỗi học sinh x mỗi buổi đúng một dòng, em thiếu dòng = chưa xếp", () => {
    const g = ghepKetQua(kq, bd);
    expect(g.ok).toBe(true);
    if (!g.ok) return;
    expect(g.rows).toHaveLength(4);
    const m2t2 = g.rows.find((r) => r.membership_id === "m-2" && r.day_id === "d-t2")!;
    expect(m2t2).toMatchObject({ club_id: "c-tudo", rank: null, lottery_no: 4, reason: "Xếp vào Tự do.", round: 2 });
    expect(m2t2.lines.map((l) => [l.club_id, l.waitlist_pos])).toEqual([["c-robot", 3], ["c-tudo", null]]);
    const m2t3 = g.rows.find((r) => r.membership_id === "m-2" && r.day_id === "d-t3")!;
    expect(m2t3).toMatchObject({ club_id: null, rank: null, reason: "", lines: [] });
    expect(g.rows.find((r) => r.membership_id === "m-1" && r.day_id === "d-t3")).toMatchObject({ club_id: "c-co", rank: 2, lottery_no: 12 });
  });

  it("mã lạ từ động cơ -> lỗi, không ghi nửa vời", () => {
    expect(ghepKetQua({ ...kq, rows: [["H9", "T2", "CLB001", null, 1, 1]] }, bd)).toEqual({ ok: false, code: "du_lieu_sai" });
    expect(ghepKetQua({ ...kq, rows: [["H1", "T2", "CLB099", null, 1, 1]] }, bd)).toEqual({ ok: false, code: "du_lieu_sai" });
  });

  it("cắt câu quá dài", () => {
    const dai = { ...kq, ly_do: [{ ...kq.ly_do[1], cau: "x".repeat(900) }] };
    const g = ghepKetQua(dai, bd);
    expect(g.ok && g.rows.find((r) => r.membership_id === "m-2" && r.day_id === "d-t2")!.reason.length).toBe(600);
  });
});

describe("C1 tiện ích", () => {
  it("giai đoạn được xếp khớp SQL", () => {
    expect(["CLOSED", "DEMAND_REVIEW", "ALLOCATED"].every((g) => coTheXep(g as never))).toBe(true);
    expect(["OPEN", "PUBLISHED", "SETUP"].some((g) => coTheXep(g as never))).toBe(false);
  });
  it("dấu đầu vào ổn định, đổi khi dữ liệu đổi", () => {
    expect(bamDauVao({ a: 1 })).toMatch(/^[0-9a-f]{64}$/);
    expect(bamDauVao({ a: 1 })).toBe(bamDauVao({ a: 1 }));
    expect(bamDauVao({ a: 2 })).not.toBe(bamDauVao({ a: 1 }));
  });
  it("đếm đổi chỗ giữa hai lần", () => {
    const a = [{ membership_id: "m", day_id: "d", club_id: "x" }, { membership_id: "n", day_id: "d", club_id: null }];
    expect(soDoiCho(a, a)).toBe(0);
    expect(soDoiCho(a, [{ membership_id: "m", day_id: "d", club_id: "y" }, { membership_id: "n", day_id: "d", club_id: null }])).toBe(1);
  });
});
