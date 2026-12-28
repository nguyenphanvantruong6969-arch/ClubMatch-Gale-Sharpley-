/**
 * GL6: trang đăng ký của học sinh. Đo trên 700 phiếu: đọc `registration` không lọc theo em mất 317 ms vì RLS gọi hàm kiểm quyền trên
 * TỪNG phiếu; lọc theo `membership_id` thì chỉ mục chỉ chạm một dòng. Cũng bỏ lần đọc câu lạc bộ lặp và các lần đợi nối tiếp.
 */
import { describe, expect, it } from "vitest";
import type { Rest } from "../src/lib/db/rest";
import { docDemand, docTrangDangKy } from "../src/lib/dang_ky/du_lieu";
import { dungLaiPhieu } from "../src/lib/hoc_ky/phieu_dang_ky";

/** `coHam`: CSDL đã chạy migration QM2 (có hàm `dem_cho`) hay chưa. */
function may(coHam = false) {
  const goi: { bang: string; q: string; dot: number }[] = [];
  let dot = 0;
  let cho: (() => void)[] = [];
  const select = (bang: string, q = "") => {
    // Mọi lời gọi phát ra trong cùng một nhịp được trả lời cùng lúc: `dot` đếm số lượt đi về nối tiếp.
    if (!cho.length) setTimeout(() => { dot++; const ds = cho; cho = []; ds.forEach((f) => f()); }, 0);
    goi.push({ bang, q, dot });
    const bangDl: Record<string, unknown[]> = {
      term: [{ id: "h1", org_id: "o1", name: "HK", phase: "OPEN" }],
      session_day: [{ id: "d1", label: "T2" }],
      club: [{ id: "c1", day_id: "d1", name: "A", type: "LIMITED" }, { id: "c2", day_id: "d1", name: "B", type: "SELECTIVE", challenge: { opens_at: "a", closes_at: "b" } }],
      registration: [{
        id: "r1", status: "submitted", submitted_at: null,
        preference: [{ day_id: "d1", club_id: "c1", rank: 1, medal: [{ medal: "GOLD", is_default: false }] }, { day_id: "d1", club_id: "c2", rank: 2, medal: [] }],
      }],
      club_demand: [{ club_id: "c1", chosen: 3, capacity: 5 }],
    };
    return new Promise((xong) => cho.push(() => xong({ ok: true, data: bangDl[bang] ?? [], errors: [] })));
  };
  const rpc = (ham: string, tham: object) => {
    goi.push({ bang: `rpc:${ham}`, q: JSON.stringify(tham), dot });
    return Promise.resolve(coHam
      ? { ok: true, data: [{ club_id: "c1", chosen: 3, capacity: 5 }], errors: [] }
      : { ok: false, data: null, errors: [{ code: "khong_tim_thay", params: {} }] });
  };
  return { rest: { select, rpc } as unknown as Rest, goi, soDot: () => dot };
}

describe("GL6 đọc trang đăng ký", () => {
  it("chỉ đọc phiếu của chính em, câu lạc bộ đọc một lần, tối đa 3 lượt đi về nối tiếp", async () => {
    const m = may();
    const r = await docTrangDangKy(m.rest, "o1", undefined, "m1");
    expect(r.ok).toBe(true);
    expect(r.data!.trangThai).toBe("submitted");
    expect(r.data!.cho).toEqual({ c1: { chosen: 3, capacity: 5 } });
    expect(m.goi.find((g) => g.bang === "registration")!.q).toContain("membership_id=eq.m1");
    expect(m.goi.filter((g) => g.bang === "club")).toHaveLength(1);
    expect(m.goi.find((g) => g.bang === "club_demand")!.q).toContain("club_id=in.(c1,c2)");
    expect(m.soDot()).toBeLessThanOrEqual(3);
    // QM6: phiếu, thứ tự, huy chương đi trong một lời gọi; khung giờ thử thách đi cùng câu lạc bộ.
    expect(m.goi.map((g) => g.bang).sort()).toEqual(["club", "club_demand", "registration", "rpc:dem_cho", "session_day", "term"]);
    expect(r.data!.phieu).toEqual(dungLaiPhieu([{ id: "d1", label: "T2" }],
      [{ day_id: "d1", club_id: "c1", rank: 1 }, { day_id: "d1", club_id: "c2", rank: 2 }],
      [{ day_id: "d1", club_id: "c1", medal: "GOLD", is_default: false }]));
    expect(r.data!.clb.map((c) => c.thuThach)).toEqual([undefined, { opens_at: "a", closes_at: "b" }]);
    expect(r.data!.clb.some((c) => "challenge" in c)).toBe(false);
  });

  it("không biết phiếu của ai thì không lọc (RLS vẫn là ranh giới quyền)", async () => {
    const m = may();
    await docTrangDangKy(m.rest, "o1");
    expect(m.goi.find((g) => g.bang === "registration")!.q).not.toContain("membership_id");
  });

  it("QM2: có hàm dem_cho thì đếm chỗ bằng một lời gọi, không đọc view", async () => {
    const m = may(true);
    const r = await docTrangDangKy(m.rest, "o1", undefined, "m1");
    expect(r.data!.cho).toEqual({ c1: { chosen: 3, capacity: 5 } });
    expect(m.goi.find((g) => g.bang === "rpc:dem_cho")!.q).toBe('{"p_term":"h1"}');
    expect(m.goi.some((g) => g.bang === "club_demand")).toBe(false);
  });

  it("QM2: bộ đếm hỏi lại cũng chỉ một lời gọi; chưa có hàm thì đọc như cũ", async () => {
    const moi = may(true);
    await docDemand(moi.rest, "h1");
    expect(moi.goi.map((g) => g.bang)).toEqual(["rpc:dem_cho"]);
    const cu = may();
    const r = await docDemand(cu.rest, "h1");
    expect(cu.goi.map((g) => g.bang)).toEqual(["rpc:dem_cho", "club", "club_demand"]);
    expect(r.data).toHaveLength(1);
  });
});
