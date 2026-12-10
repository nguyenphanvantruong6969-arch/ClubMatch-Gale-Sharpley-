import { describe, expect, it } from "vitest";
import { buocTiep, ghepDauVaoXuat, tachMaHocSinh, type Clb, type NguonXuat } from "../src/lib/hoc_ky/du_lieu";
import { GIAI_DOAN, chuyenDuoc } from "../src/lib/hoc_ky/giai_doan";
import { dungBanMau } from "../src/lib/hoc_ky/xuat_so_nhap";

describe("buocTiep", () => {
  it("lấy từ bảng của giai_doan.ts: mọi bước đề nghị đều là chuyển hợp lệ, và ngược lại", () => {
    for (const g of GIAI_DOAN) {
      const { tien, lui } = buocTiep(g);
      const hopLe = GIAI_DOAN.filter((x) => chuyenDuoc(g, x));
      expect([tien, lui].filter(Boolean).sort()).toEqual([...hopLe].sort());
    }
  });
});

describe("tachMaHocSinh", () => {
  it("tách theo dòng, phẩy, chấm phẩy, tab; bỏ trống và trùng", () => {
    expect(tachMaHocSinh("S001, S002;S003\nS001\t\n\n S004 ")).toEqual({ ma: ["S001", "S002", "S003", "S004"], sai: [], qua: false });
  });
  it("mã sai dạng không bao giờ lọt vào danh sách mã", () => {
    const r = tachMaHocSinh("S1\n<script>alert(1)</script>\nok.1\n$(rm -rf)\nS 2");
    expect(r.ma).toEqual(["S1", "ok.1"]);
    expect(r.sai).toEqual(["<script>alert(1)</script>", "$(rm -rf)", "S 2"]);
  });
  it("quá nhiều mã bị cắt và báo", () => {
    const r = tachMaHocSinh(Array.from({ length: 2500 }, (_, i) => `S${i}`).join("\n"));
    expect(r.qua).toBe(true);
    expect(r.ma.length).toBe(2000);
  });
});

const clb = (id: string, name: string, day_id: string, type: Clb["type"], extra: Partial<Clb> = {}): Clb => ({
  id, term_id: "T", day_id, name, description: "", type, capacity: type === "FREE" ? null : 3, room_capacity: type === "FREE" ? 30 : null,
  min_members: null, max_groups: null, approved: true, setup_answers: type === "SELECTIVE" ? { diem_san: 5 } : {}, ...extra,
});

function nguon(): NguonXuat {
  return {
    buoi: [{ id: "d2", term_id: "T", label: "T3", weekday: 2 }, { id: "d1", term_id: "T", label: "T2", weekday: 1 }],
    clb: [clb("u-b", "B Robot", "d1", "LIMITED"), clb("u-a", "A Cờ vua", "d1", "FREE"), clb("u-c", "C Lập trình", "d2", "SELECTIVE"), clb("u-d", "A Bóng rổ", "d2", "FREE")],
    hocSinh: [
      { id: "m2", user_id: "u2", student_code: "S002", class_name: "10A1" },
      { id: "m1", user_id: "u1", student_code: "S001", class_name: "10A1" },
      { id: "m3", user_id: "u3", student_code: null, class_name: null },
    ],
    ten: new Map([["u1", "An"], ["u2", "Bình"]]),
    phieu: [{ id: "r1", membership_id: "m1" }],
    nguyenVong: [
      { registration_id: "r1", day_id: "d1", club_id: "u-b", rank: 2 }, { registration_id: "r1", day_id: "d1", club_id: "u-a", rank: 1 },
      { registration_id: "r1", day_id: "d2", club_id: "u-c", rank: 1 },
    ],
    huyChuong: [{ registration_id: "r1", club_id: "u-b", medal: "GOLD", is_default: true }],
    diem: new Map([["m1:u-c", 8]]),
  };
}

describe("ghepDauVaoXuat", () => {
  it("mã CLB = CLB001... theo (buổi, tên); nguyện vọng theo hạng; huy chương và điểm đúng chỗ", () => {
    const d = ghepDauVaoXuat(nguon());
    expect(d.days).toEqual(["T2", "T3"]);
    expect(d.clubs.map((c) => [c.code, c.name])).toEqual([["CLB002", "B Robot"], ["CLB001", "A Cờ vua"], ["CLB004", "C Lập trình"], ["CLB003", "A Bóng rổ"]]);
    const an = d.students.find((s) => s.code === "S001")!;
    expect(an.preferences.map((p) => [p.club, p.medal, p.takesChallenge, p.score])).toEqual([
      ["CLB001", null, false, null], ["CLB002", "GOLD", false, null], ["CLB004", null, true, 8],
    ]);
    expect(an).toMatchObject({ name: "An", className: "10A1" });
  });

  it("học sinh chưa nộp phiếu vẫn có dòng (không nguyện vọng); thiếu mã dùng id", () => {
    const d = ghepDauVaoXuat(nguon());
    expect(d.students.find((s) => s.code === "S002")!.preferences).toEqual([]);
    expect(d.students.find((s) => s.code === "m3")).toBeTruthy();
  });

  it("CLB Tự do không có chỉ tiêu; Tuyển chọn lấy điểm sàn từ phiếu thiết lập", () => {
    const d = ghepDauVaoXuat(nguon());
    expect(d.clubs.find((c) => c.name === "A Cờ vua")).toMatchObject({ capacity: null, floorScore: null, roomCapacity: 30 });
    expect(d.clubs.find((c) => c.name === "C Lập trình")).toMatchObject({ capacity: 3, floorScore: 5 });
  });

  it("dựng JSON dinhDang 1 đúng khuôn kiosk (khóa, thứ tự học sinh theo lớp rồi mã)", () => {
    const j = dungBanMau(ghepDauVaoXuat(nguon()));
    expect(j.dinhDang).toBe(1);
    expect(j.hocSinh.map((h) => h.ma)).toEqual(["m3", "S001", "S002"]);
    expect(Object.keys(j.clb[0]).sort()).toEqual(["buoi", "chiTieu", "diemSan", "loai", "ma", "phong", "sucChuaPhong", "ten"]);
    expect(Object.keys(j.hocSinh.find((h) => h.ma === "S001")!.nv[0]).sort()).toEqual(["clb", "diem", "huyChuong", "thi"]);
  });
});

describe("docNguonXuat", () => {
  it("chỉ lấy phiếu ĐÃ NỘP: truy vấn có status=eq.submitted và nguyện vọng/huy chương của phiếu khác bị loại", async () => {
    const { docNguonXuat } = await import("../src/lib/hoc_ky/du_lieu");
    const { Rest } = await import("../src/lib/supabase/rest");
    const goi: string[] = [];
    const bang: Record<string, unknown[]> = {
      session_day: [{ id: "d1", term_id: "T", label: "T2", weekday: 1 }],
      club: [clb("c1", "A", "d1", "LIMITED")],
      membership: [{ id: "m1", user_id: "u1", student_code: "S1", class_name: "10A" }],
      registration: [{ id: "r1", membership_id: "m1" }],
      preference: [{ registration_id: "r1", day_id: "d1", club_id: "c1", rank: 1 }, { registration_id: "rNhap", day_id: "d1", club_id: "c1", rank: 1 }],
      medal: [{ registration_id: "r1", club_id: "c1", medal: "GOLD", is_default: true }, { registration_id: "rNhap", club_id: "c1", medal: "SILVER", is_default: true }],
      profile: [{ user_id: "u1", full_name: "An" }],
    };
    const f = (async (url: string) => {
      goi.push(url);
      const t = /\/rest\/v1\/([a-z_]+)/.exec(url)![1];
      return new Response(JSON.stringify(bang[t] ?? []), { status: 200 });
    }) as unknown as typeof fetch;
    const rest = new Rest({ url: "https://x.co", anonKey: "k" }, "t", f);
    const r = await docNguonXuat(rest, { id: "T", org_id: "O", name: "x", phase: "CLOSED", opens_at: null, closes_at: null, copied_from: null });
    expect(r.ok).toBe(true);
    expect(goi.some((u) => u.includes("/registration?") && u.includes("status=eq.submitted"))).toBe(true);
    expect(r.data!.nguyenVong.map((v) => v.registration_id)).toEqual(["r1"]);
    expect(r.data!.huyChuong.map((v) => v.registration_id)).toEqual(["r1"]);
  });
});
