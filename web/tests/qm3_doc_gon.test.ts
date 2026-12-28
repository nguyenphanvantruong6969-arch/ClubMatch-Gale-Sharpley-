/**
 * QM3: trang học kỳ của quản trị đếm học sinh mà không tải cả danh sách, và lời gọi Data API chậm được ghi lại (chỉ tên bảng).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { Rest } from "../src/lib/db/rest";
import { docChiTiet, type HocKy } from "../src/lib/hoc_ky/du_lieu";

const KY = { id: "h1", org_id: "o1", name: "HK", phase: "PRECHECK" } as HocKy;

function may(demDuoc: boolean) {
  const goi: string[] = [];
  const select = (bang: string, q = "") => {
    goi.push(`${bang}?${q}`);
    const dl: Record<string, unknown[]> = {
      reserve_member: [{ group_id: "g1", membership_id: "m7" }],
      membership: q.includes("role=eq.club_staff") ? [] : q.startsWith("id=in.") ? [{ id: "m7", student_code: "HS0007" }]
        : [{ id: "m7", student_code: "HS0007", status: "active" }, { id: "m8", student_code: "HS0008", status: "pending" }],
    };
    return Promise.resolve({ ok: true, data: dl[bang] ?? [], errors: [] });
  };
  const dem = (bang: string, q: string) => {
    goi.push(`dem:${bang}?${q}`);
    return Promise.resolve(demDuoc ? { ok: true, data: 800, errors: [] } : { ok: false, data: null, errors: [{ code: "loi_chung", params: {} }] });
  };
  return { rest: { select, dem } as unknown as Rest, goi };
}

describe("QM3 đọc gọn trang học kỳ", () => {
  it("đếm bằng máy chủ, chỉ đọc học sinh thuộc nhóm dự trữ", async () => {
    const m = may(true);
    const r = await docChiTiet(m.rest, KY);
    expect(r.data!.soHocSinhActive).toBe(800);
    expect(r.data!.thanhVienNhom.g1).toEqual([{ id: "m7", ma: "HS0007" }]);
    const hs = m.goi.filter((g) => g.startsWith("membership?") && !g.includes("club_staff"));
    expect(hs).toHaveLength(1);
    expect(hs[0]).toContain("id=in.(m7)");
  });

  it("Data API không trả số đếm thì đọc như cũ", async () => {
    const r = await docChiTiet(may(false).rest, KY);
    expect(r.data!.soHocSinhActive).toBe(1);
    expect(r.data!.thanhVienNhom.g1).toEqual([{ id: "m7", ma: "HS0007" }]);
  });
});

describe("QM3 Rest.dem và lời gọi chậm", () => {
  afterEach(() => vi.restoreAllMocks());
  const tra = (range: string | null) => async () => new Response("[]", { status: 200, headers: range ? { "content-range": range } : {} });

  it("đọc số đếm từ Content-Range; không có thì báo lỗi riêng", async () => {
    const co = await new Rest({ url: "https://x.test/db" }, "t", tra("*/800") as typeof fetch).dem("membership", "select=id");
    expect(co.data).toBe(800);
    const khong = await new Rest({ url: "https://x.test/db" }, "t", tra(null) as typeof fetch).dem("membership", "select=id");
    expect(khong.errors[0].code).toBe("loi_chung");
  });

  it("chậm từ 500 ms thì ghi tên bảng và thời gian, không ghi bộ lọc", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    let gio = 0;
    vi.spyOn(performance, "now").mockImplementation(() => (gio += 700));
    await new Rest({ url: "https://x.test/db" }, "t", tra(null) as typeof fetch).select("profile", "user_id=eq.bi-mat");
    const dong = log.mock.calls.map((c) => String(c[0])).find((d) => d.includes('"cham"'))!;
    expect(JSON.parse(dong)).toEqual({ loai: "cham", dich: "profile", ms: 700 });
    expect(dong).not.toContain("bi-mat");
  });
});
