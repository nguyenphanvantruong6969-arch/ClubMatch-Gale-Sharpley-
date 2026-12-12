import { describe, expect, it } from "vitest";
import { docNguonXuat, type HocKy } from "../src/lib/hoc_ky/du_lieu";
import { Rest } from "../src/lib/supabase/rest";

const hocKy: HocKy = { id: "11111111-1111-4111-8111-111111111111", org_id: "22222222-2222-4222-8222-222222222222", name: "HK", phase: "OPEN", opens_at: null, closes_at: null, copied_from: null };

describe("xuất Sổ nhập chốt lượt bỏ dở trước khi đọc điểm (FIX L4-2)", () => {
  it("gọi chot_qua_han_hoc_ky đầu tiên, rồi mới đọc challenge và score", async () => {
    const goi: string[] = [];
    const fake = (async (url: string) => {
      const u = new URL(url).pathname.replace("/rest/v1/", "");
      goi.push(u);
      if (u.startsWith("rpc/")) return new Response(JSON.stringify({ ok: true, data: { da_chot: 1 }, errors: [] }));
      if (u === "club") return new Response(JSON.stringify([{ id: "c1", term_id: hocKy.id, day_id: "d1", name: "T", type: "SELECTIVE", capacity: 3, setup_answers: {} }]));
      if (u === "challenge") return new Response(JSON.stringify([{ id: "t1", club_id: "c1", pass_mark: 5 }]));
      return new Response("[]");
    }) as unknown as typeof fetch;
    const r = await docNguonXuat(new Rest({ url: "https://x.supabase.co", anonKey: "k" }, "a.b.c", fake), hocKy);
    expect(r.ok).toBe(true);
    expect(goi[0]).toBe("rpc/chot_qua_han_hoc_ky");
    expect(goi.indexOf("challenge")).toBeGreaterThan(0);
    expect(goi.indexOf("score")).toBeGreaterThan(goi.indexOf("challenge"));
    expect(goi.indexOf("rpc/chot_qua_han_hoc_ky")).toBeLessThan(goi.indexOf("score"));
  });
});
