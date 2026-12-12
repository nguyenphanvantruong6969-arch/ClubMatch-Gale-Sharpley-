import { describe, expect, it } from "vitest";
import { cauHinhTuMoiTruong, maLoiTuHttp, Rest } from "../src/lib/supabase/rest";

const cfg = { url: "https://x.supabase.co", anonKey: "anon" };
type Goi = { url: string; init: RequestInit };

function gia(status: number, body: unknown, ghi: Goi[] = []) {
  return (async (url: string, init: RequestInit) => {
    ghi.push({ url, init });
    return new Response(body === null ? "" : JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
}

describe("cauHinhTuMoiTruong", () => {
  it("cần cả địa chỉ và khóa; cắt dấu / cuối", () => {
    expect(cauHinhTuMoiTruong({ SUPABASE_URL: "https://a.co/", SUPABASE_ANON_KEY: "k" })).toEqual({ url: "https://a.co", anonKey: "k" });
    expect(cauHinhTuMoiTruong({ SUPABASE_URL: "https://a.co" })).toBeNull();
    expect(cauHinhTuMoiTruong({})).toBeNull();
    // C2: Neon Data API wins and needs no anon key; a URL that is not .../rest/v1 over https is ignored.
    const neon = "https://ep-x.apirest.c-2.ap-southeast-1.aws.neon.tech/neondb/rest/v1/";
    expect(cauHinhTuMoiTruong({ NEON_DATA_API_URL: neon, SUPABASE_URL: "https://a.co", SUPABASE_ANON_KEY: "k" })).toEqual({
      url: "https://ep-x.apirest.c-2.ap-southeast-1.aws.neon.tech/neondb",
      anonKey: "",
    });
    expect(cauHinhTuMoiTruong({ NEON_DATA_API_URL: "http://x/rest/v1" })).toBeNull();
    expect(cauHinhTuMoiTruong({ NEON_DATA_API_URL: "https://x/neondb" })).toBeNull();
  });
});

describe("maLoiTuHttp", () => {
  it.each([
    [401, null, "khong_dang_nhap"], [403, null, "khong_du_quyen"], [409, { code: "23505" }, "da_ton_tai"],
    [400, { code: "23514" }, "du_lieu_sai"], [403, { code: "42501" }, "khong_du_quyen"], [404, null, "khong_tim_thay"], [500, null, "loi_chung"],
  ])("%s %j -> %s", (st, body, ma) => expect(maLoiTuHttp(st, body)).toBe(ma));
});

describe("Rest", () => {
  it("mọi lời gọi mang apikey và token của người dùng, không cache", async () => {
    const ghi: Goi[] = [];
    const r = new Rest(cfg, "tok.en.x", gia(200, [{ id: 1 }], ghi));
    const kq = await r.select<{ id: number }>("term", "org_id=eq.1");
    expect(kq).toEqual({ ok: true, data: [{ id: 1 }], errors: [] });
    expect(ghi[0].url).toBe("https://x.supabase.co/rest/v1/term?org_id=eq.1");
    const h = ghi[0].init.headers as Record<string, string>;
    expect(h.apikey).toBe("anon");
    expect(h.Authorization).toBe("Bearer tok.en.x");
    expect(ghi[0].init.cache).toBe("no-store");
  });

  it("Neon Data API: không gửi apikey rỗng, vẫn gửi token", async () => {
    const ghi: Goi[] = [];
    await new Rest({ url: "https://ep.neon.tech/neondb", anonKey: "" }, "tok.en.x", gia(200, [], ghi)).select("term");
    expect(ghi[0].url).toBe("https://ep.neon.tech/neondb/rest/v1/term");
    const h = ghi[0].init.headers as Record<string, string>;
    expect("apikey" in h).toBe(false);
    expect(h.Authorization).toBe("Bearer tok.en.x");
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
