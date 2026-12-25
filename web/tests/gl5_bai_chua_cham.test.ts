/**
 * GL5: kiosk từ chối "Chốt và xếp" khi còn bài thi chưa có điểm (`dk_thieu_diem`). Web phải làm như vậy: bài đã nộp mà chưa chấm
 * không được coi là "không thi". Dữ liệu MÔ PHỎNG.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Rest } from "../src/lib/db/rest";
import { xepThu } from "../src/lib/phan_bo/chay";

const sqlGoi = vi.hoisted(() => [] as string[]);
vi.mock("server-only", () => ({}));
vi.mock("../src/lib/db/admin", () => ({
  sqlDichVu: () => async (text: string) => {
    sqlGoi.push(text);
    return [{ kq: { ok: true, errors: [], data: { seed: 7, dau_van_tay: "x" } } }];
  },
}));

const HK = { id: "t1", org_id: "o1", name: "HK", phase: "CLOSED", opens_at: null, closes_at: null, copied_from: null };

function rest(o: { diem: boolean; chon: boolean }) {
  const bang: Record<string, unknown[]> = {
    term: [HK],
    session_day: [{ id: "d1", term_id: "t1", label: "T2", weekday: 2 }],
    club: [{ id: "f", term_id: "t1", day_id: "d1", name: "A", type: "FREE", capacity: null, room_capacity: 30, setup_answers: {} },
      { id: "s", term_id: "t1", day_id: "d1", name: "B", type: "SELECTIVE", capacity: 2, room_capacity: 30, setup_answers: {} }],
    membership: [{ id: "m1", user_id: "u1", student_code: "HS01", class_name: "10A" }],
    registration: [{ id: "r1", membership_id: "m1" }],
    preference: [{ registration_id: "r1", day_id: "d1", club_id: o.chon ? "s" : "f", rank: 1 }],
    medal: [], profile: [{ user_id: "u1", full_name: "Em A" }],
    challenge: [{ id: "c1", club_id: "s", pass_mark: 5 }],
    score: o.diem ? [{ challenge_id: "c1", membership_id: "m1", final_score: 8 }] : [],
    attempt: [{ challenge_id: "c1", membership_id: "m1" }],
    reserve_group: [], reserve_member: [],
  };
  const goi = (async (u: string | URL | Request) => {
    const duong = new URL(String(u)).pathname.split("/rest/v1/")[1];
    if (duong === "rpc/term_admin") return Response.json(true);
    if (duong.startsWith("rpc/")) return Response.json({ ok: true, errors: [], data: null });
    return Response.json(bang[duong] ?? []);
  }) as typeof fetch;
  return new Rest({ url: "https://x.example/neondb" }, "t", goi);
}

const xep = (o: { diem: boolean; chon: boolean }) => xepThu({ rest: rest(o), token: "t", uid: "u" }, "t1", "https://web.example");
let goiDongCo = 0;

describe("GL5: bài thử thách chưa chấm", () => {
  beforeEach(() => {
    sqlGoi.length = 0;
    goiDongCo = 0;
    vi.stubGlobal("fetch", vi.fn(async () => {
      goiDongCo++;
      return Response.json({ ok: false, data: null, errors: [{ code: "dung_o_dong_co", params: {} }] });
    }));
  });

  it("em chọn CLB tuyển chọn, đã nộp bài, chưa có điểm: từ chối xếp và không gọi động cơ", async () => {
    const r = await xep({ diem: false, chon: true });
    expect(r.errors).toEqual([{ code: "thieu_diem_cham", params: { n: 1 } }]);
    expect(goiDongCo).toBe(0);
    expect(sqlGoi.some((s) => s.includes("ghi_lan_xep"))).toBe(false);
  });

  it("đã có điểm thì xếp như trước", async () => {
    expect((await xep({ diem: true, chon: true })).errors[0].code).toBe("dung_o_dong_co");
  });

  it("bài của CLB em không còn chọn thì không chặn (kiosk cũng vậy)", async () => {
    expect((await xep({ diem: false, chon: false })).errors[0].code).toBe("dung_o_dong_co");
  });
});
