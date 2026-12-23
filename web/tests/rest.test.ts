import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cauHinhTuMoiTruong, maLoiTuHttp, Rest } from "../src/lib/db/rest";

const cfg = { url: "https://x.neon.tech/neondb" };
type Goi = { url: string; init: RequestInit };

function gia(status: number, body: unknown, ghi: Goi[] = []) {
  return (async (url: string, init: RequestInit) => {
    ghi.push({ url, init });
    return new Response(body === null ? "" : JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
}

describe("cauHinhTuMoiTruong", () => {
  it("chỉ Data API của Neon qua https, kết thúc /rest/v1; cắt dấu / cuối", () => {
    const neon = "https://ep-x.apirest.c-2.ap-southeast-1.aws.neon.tech/neondb/rest/v1/";
    expect(cauHinhTuMoiTruong({ NEON_DATA_API_URL: neon })).toEqual({ url: "https://ep-x.apirest.c-2.ap-southeast-1.aws.neon.tech/neondb" });
    expect(cauHinhTuMoiTruong({})).toBeNull();
    for (const sai of ["http://x/neondb/rest/v1", "https://x/neondb", "https://x/rest/v1", "https://u:p@x/neondb/rest/v1",
      "https://x/neondb/rest/v1?a=1", "ftp://x/neondb/rest/v1"]) {
      expect(cauHinhTuMoiTruong({ NEON_DATA_API_URL: sai })).toBeNull();
    }
    // C8: Supabase không còn được dùng, kể cả khi còn biến cũ.
    expect(cauHinhTuMoiTruong({ SUPABASE_URL: "https://a.co", SUPABASE_ANON_KEY: "k" })).toBeNull();
  });
});

describe("maLoiTuHttp", () => {
  it.each([
    [401, null, "khong_dang_nhap"], [403, null, "khong_du_quyen"], [409, { code: "23505" }, "da_ton_tai"],
    [400, { code: "23514" }, "du_lieu_sai"], [403, { code: "42501" }, "khong_du_quyen"], [404, null, "khong_tim_thay"], [500, null, "loi_chung"],
    [405, { code: "25006" }, "che_do_chi_doc"], [400, { code: "25006" }, "che_do_chi_doc"],
  ])("%s %j -> %s", (st, body, ma) => expect(maLoiTuHttp(st, body)).toBe(ma));
});

describe("Rest", () => {
  it("mọi lời gọi mang token của người dùng, không apikey, không cache", async () => {
    const ghi: Goi[] = [];
    const r = new Rest(cfg, "tok.en.x", gia(200, [{ id: 1 }], ghi));
    const kq = await r.select<{ id: number }>("term", "org_id=eq.1");
    expect(kq).toEqual({ ok: true, data: [{ id: 1 }], errors: [] });
    expect(ghi[0].url).toBe("https://x.neon.tech/neondb/rest/v1/term?org_id=eq.1");
    const h = ghi[0].init.headers as Record<string, string>;
    expect("apikey" in h).toBe(false);
    expect(h.Authorization).toBe("Bearer tok.en.x");
    expect(ghi[0].init.cache).toBe("no-store");
  });

  it("lỗi mạng -> khong_ket_noi, không ném", async () => {
    const r = new Rest(cfg, "t", (async () => { throw new Error("down"); }) as unknown as typeof fetch);
    expect((await r.select("term")).errors[0].code).toBe("khong_ket_noi");
  });

  it("phản hồi không phải JSON -> loi_chung", async () => {
    const r = new Rest(cfg, "t", (async () => new Response("<html>", { status: 200 })) as unknown as typeof fetch);
    expect((await r.select("term")).errors[0].code).toBe("loi_chung");
  });

  it("RLS lọc im lặng: sửa/xóa/thêm không dòng nào = khong_du_quyen, KHÔNG báo thành công", async () => {
    const r = new Rest(cfg, "t", gia(200, []));
    expect((await r.patch("club", "id=eq.1", { approved: true })).errors[0].code).toBe("khong_du_quyen");
    expect((await r.delete("club_staff", "club_id=eq.1")).errors[0].code).toBe("khong_du_quyen");
    expect((await r.insert("club", { name: "x" })).errors[0].code).toBe("khong_du_quyen");
    const ok = new Rest(cfg, "t", gia(200, [{ id: 1 }]));
    expect((await ok.patch("club", "id=eq.1", {})).ok).toBe(true);
  });

  it("insertKhongDoc gửi return=minimal và coi 201 rỗng là thành công (DT1: bảng term)", async () => {
    const ghi: RequestInit[] = [];
    const goi = (async (_u: string, init: RequestInit) => {
      ghi.push(init);
      return new Response(null, { status: 201 });
    }) as unknown as typeof fetch;
    const r = await new Rest({ url: "https://x.neon.tech/neondb" }, "t", goi).insertKhongDoc("term", { name: "HK1" });
    expect(r).toEqual({ ok: true, data: null, errors: [] });
    expect((ghi[0].headers as Record<string, string>).Prefer).toBe("return=minimal");
  });

  it("DT1: tạo học kỳ KHÔNG xin trả dòng (policy term_select tra chính bảng term nên RETURNING luôn bị 42501)", () => {
    const ma = readFileSync(join(__dirname, "../src/app/[locale]/a/[org]/hoc-ky/actions.ts"), "utf-8");
    expect(ma).toContain('insertKhongDoc("term"');
    expect(ma).not.toMatch(/\.insert(<[^>]*>)?\("term"/);
  });

  it("insert gửi Prefer: return=representation và thân JSON", async () => {
    const ghi: Goi[] = [];
    await new Rest(cfg, "t", gia(201, [{ id: 1 }], ghi)).insert("term", { name: "a" });
    expect((ghi[0].init.headers as Record<string, string>).Prefer).toBe("return=representation");
    expect(ghi[0].init.body).toBe('{"name":"a"}');
  });

  it("rpc: hàm SQL trả {ok,data,errors} thì giữ nguyên, kể cả ok=false", async () => {
    const loi = { ok: false, data: null, errors: [{ code: "ngay_thieu_clb_tu_do", params: { ngay: "T2" } }] };
    const r = await new Rest(cfg, "t", gia(200, loi)).rpc("kiem_tra_chuyen", { p_term: "x", p_to: "OPEN" });
    expect(r).toEqual({ ok: false, data: null, errors: loi.errors });
  });

  it("rpc: lỗi HTTP -> mã lỗi từ trạng thái", async () => {
    const r = await new Rest(cfg, "t", gia(401, { message: "JWT expired" })).rpc("chuyen_giai_doan", {});
    expect(r.ok).toBe(false);
    expect(r.errors[0].code).toBe("khong_dang_nhap");
  });

  it("rpc: giá trị thường (không có khung) vẫn là ok", async () => {
    const r = await new Rest(cfg, "t", gia(200, true)).rpc<boolean>("term_admin", {});
    expect(r).toEqual({ ok: true, data: true, errors: [] });
  });
});
