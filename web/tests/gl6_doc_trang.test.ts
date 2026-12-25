/**
 * GL6: trang đăng ký của học sinh. Đo trên 700 phiếu: đọc `registration` không lọc theo em mất 317 ms vì RLS gọi hàm kiểm quyền trên
 * TỪNG phiếu; lọc theo `membership_id` thì chỉ mục chỉ chạm một dòng. Cũng bỏ lần đọc câu lạc bộ lặp và các lần đợi nối tiếp.
 */
import { describe, expect, it } from "vitest";
import type { Rest } from "../src/lib/db/rest";
import { docTrangDangKy } from "../src/lib/dang_ky/du_lieu";

function may() {
  const goi: { bang: string; q: string; dot: number }[] = [];
  let dot = 0;
  let cho: (() => void)[] = [];
  const select = (bang: string, q = "") => {
    // Mọi lời gọi phát ra trong cùng một nhịp được trả lời cùng lúc: `dot` đếm số lượt đi về nối tiếp.
    if (!cho.length) setTimeout(() => { dot++; const ds = cho; cho = []; ds.forEach((f) => f()); }, 0);
    goi.push({ bang, q, dot });
    const bangDl: Record<string, unknown[]> = {
      term: [{ id: "h1", org_id: "o1", name: "HK", phase: "OPEN" }],
      membership: [{ id: "m1" }],
      session_day: [{ id: "d1", label: "T2" }],
      club: [{ id: "c1", day_id: "d1", name: "A", type: "LIMITED" }, { id: "c2", day_id: "d1", name: "B", type: "SELECTIVE" }],
      registration: [{ id: "r1", status: "submitted", submitted_at: null }],
      club_demand: [{ club_id: "c1", chosen: 3, capacity: 5 }],
    };
    return new Promise((xong) => cho.push(() => xong({ ok: true, data: bangDl[bang] ?? [], errors: [] })));
  };
  return { rest: { select } as unknown as Rest, goi, soDot: () => dot };
}

describe("GL6 đọc trang đăng ký", () => {
  it("chỉ đọc phiếu của chính em, câu lạc bộ đọc một lần, tối đa 3 lượt đi về nối tiếp", async () => {
    const m = may();
    const r = await docTrangDangKy(m.rest, "o1", undefined, "u1");
    expect(r.ok).toBe(true);
    expect(r.data!.trangThai).toBe("submitted");
    expect(r.data!.cho).toEqual({ c1: { chosen: 3, capacity: 5 } });
    expect(m.goi.find((g) => g.bang === "membership")!.q).toContain("user_id=eq.u1");
    expect(m.goi.find((g) => g.bang === "registration")!.q).toContain("membership_id=eq.m1");
    expect(m.goi.filter((g) => g.bang === "club")).toHaveLength(1);
    expect(m.goi.find((g) => g.bang === "club_demand")!.q).toContain("club_id=in.(c1,c2)");
    expect(m.soDot()).toBeLessThanOrEqual(3);
  });

  it("không biết người dùng là ai thì đọc như trước (RLS vẫn là ranh giới quyền)", async () => {
    const m = may();
    await docTrangDangKy(m.rest, "o1");
    expect(m.goi.some((g) => g.bang === "membership")).toBe(false);
    expect(m.goi.find((g) => g.bang === "registration")!.q).not.toContain("membership_id");
  });
});
