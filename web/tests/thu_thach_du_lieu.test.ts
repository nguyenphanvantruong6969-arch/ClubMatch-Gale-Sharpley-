import { describe, expect, it } from "vitest";
import { Rest } from "../src/lib/supabase/rest";
import { docDapAn, restDichVu } from "../src/lib/thu_thach/dich_vu";
import { docCauHoi, docThuThach, ganDapAn, laNguoiQuanLy, luuCau, suaThuThach, taoThuThach, xoaCau } from "../src/lib/thu_thach/du_lieu";
import { moTaLoiThuThach } from "../src/lib/thu_thach/loi";
import type { CauHoi } from "../src/lib/thu_thach/ngan_hang";

const cfg = { url: "https://x.supabase.co", anonKey: "anon" };
type Goi = { url: string; init: RequestInit };
function gia(tra: (url: string, init: RequestInit) => { status: number; body: unknown }, ghi: Goi[] = []) {
  return (async (url: string, init: RequestInit) => {
    ghi.push({ url, init });
    const r = tra(url, init);
    return new Response(r.body === null ? "" : JSON.stringify(r.body), { status: r.status });
  }) as unknown as typeof fetch;
}
const header = (g: Goi, k: string) => (g.init.headers as Record<string, string>)[k];

describe("đọc thử thách bằng token của giáo viên", () => {
  it("docThuThach: lọc theo CLB, mã hóa tham số, trả null khi RLS ẩn", async () => {
    const ghi: Goi[] = [];
    const r = new Rest(cfg, "tok-gv", gia(() => ({ status: 200, body: [] }), ghi));
    const kq = await docThuThach(r, "a b&c");
    expect(kq).toEqual({ ok: true, data: null, errors: [] });
    expect(ghi[0].url).toContain("club_id=eq.a%20b%26c");
    expect(header(ghi[0], "Authorization")).toBe("Bearer tok-gv");
  });
  it("docCauHoi: bỏ câu đã bỏ (voided), KHÔNG có đáp án, chữ lạ được lọc", async () => {
    const ghi: Goi[] = [];
    const r = new Rest(cfg, "t", gia(() => ({
      status: 200,
      body: [{ id: "q1", kind: "mcq", body: { stem: "Câu?", options: ["a", 3, "b"] }, difficulty: "easy", bank_group: "G", points: 2, sort: 1, voided_at: null },
        { id: "q2", kind: "numeric", body: {}, difficulty: "hard", bank_group: null, points: 1, sort: 2, voided_at: null }],
    }), ghi));
    const kq = await docCauHoi(r, "c1");
    expect(ghi[0].url).toContain("voided_at=is.null");
    expect(ghi[0].url).not.toContain("question_key");
    expect(kq.data).toEqual([
      { id: "q1", kind: "mcq", stem: "Câu?", options: ["a", "b"], difficulty: "easy", bankGroup: "G", points: 2, sort: 1, key: null },
      { id: "q2", kind: "numeric", stem: "", options: undefined, difficulty: "hard", bankGroup: null, points: 1, sort: 2, key: null },
    ]);
  });
  it("laNguoiQuanLy: chỉ true khi SQL trả đúng true; lỗi hay false đều là không", async () => {
    for (const [body, mong] of [[true, true], [false, false], [null, false], ["true", false]] as const) {
      const r = new Rest(cfg, "t", gia(() => ({ status: 200, body })));
      expect(await laNguoiQuanLy(r, "c")).toBe(mong);
    }
    expect(await laNguoiQuanLy(new Rest(cfg, "t", gia(() => ({ status: 403, body: null }))), "c")).toBe(false);
  });
  it("tạo và sửa: sửa không gửi `kind` hay `club_id` (khóa bất biến)", async () => {
    const ghi: Goi[] = [];
    const r = new Rest(cfg, "t", gia(() => ({ status: 200, body: [{}] }), ghi));
    const c = { kind: "QUIZ" as const, title: "T", duration_sec: 600, per_question_sec: 60, pass_mark: 5, opens_at: "2026-12-10T08:00:00+07:00", closes_at: "2026-12-12T08:00:00+07:00",
      mix: { easy: 4, medium: 4, hard: 2 }, first_session_check: false, fast_threshold_ms: null };
    await taoThuThach(r, "club-1", c);
    await suaThuThach(r, "id-1", c);
    expect(JSON.parse(ghi[0].init.body as string)).toMatchObject({ club_id: "club-1", kind: "QUIZ" });
    const sua = JSON.parse(ghi[1].init.body as string);
    expect(sua).not.toHaveProperty("kind");
    expect(sua).not.toHaveProperty("club_id");
    expect(ghi[1].init.method).toBe("PATCH");
  });
  it("luuCau gọi soan_cau_hoi với nội dung và đáp án tách riêng; xoaCau xóa đúng câu của đúng thử thách", async () => {
    const ghi: Goi[] = [];
    const r = new Rest(cfg, "t", gia((url) => (url.includes("/rpc/") ? { status: 200, body: { ok: true, data: { id: "n" }, errors: [] } } : { status: 200, body: [{}] }), ghi));
    const c: CauHoi = { kind: "mcq", stem: "Câu?", options: ["a", "b"], difficulty: "easy", bankGroup: null, points: 1, sort: 0, key: { choice: 1 } };
    const kq = await luuCau(r, "ch-1", c);
    expect(kq.ok).toBe(true);
    expect(ghi[0].url).toContain("/rpc/soan_cau_hoi");
    const b = JSON.parse(ghi[0].init.body as string);
    expect(b.p_challenge).toBe("ch-1");
    expect(b.p_key).toEqual({ choice: 1 });
    expect(JSON.stringify(b.p_question)).not.toContain("choice");
    await xoaCau(r, "ch-1", "q-9");
    expect(ghi[1].url).toContain("id=eq.q-9");
    expect(ghi[1].url).toContain("challenge_id=eq.ch-1");
  });
});

describe("đáp án chỉ đọc bằng khóa dịch vụ", () => {
  it("restDichVu cần cả địa chỉ, khóa anon và khóa service role", () => {
    expect(restDichVu({ SUPABASE_URL: "https://x.co", SUPABASE_ANON_KEY: "a" })).toBeNull();
    expect(restDichVu({ SUPABASE_URL: "https://x.co", SUPABASE_SERVICE_ROLE_KEY: "s" })).toBeNull();
    expect(restDichVu({ SUPABASE_URL: "https://x.co", SUPABASE_ANON_KEY: "a", SUPABASE_SERVICE_ROLE_KEY: "s" })).not.toBeNull();
  });
  it("docDapAn: dùng khóa service role (không phải token giáo viên), đọc theo lô 40, chỉ nhận dạng đáp án hợp lệ", async () => {
    const ghi: Goi[] = [];
    const svc = restDichVu({ SUPABASE_URL: "https://x.co", SUPABASE_ANON_KEY: "a", SUPABASE_SERVICE_ROLE_KEY: "SERVICE" },
      gia((url) => {
        const ids = /in\.\(([^)]*)\)/.exec(url)![1].split(",");
        return { status: 200, body: ids.map((id, i) => ({ question_id: id, answer_key: i % 3 === 0 ? { choice: 1 } : i % 3 === 1 ? { value: 2.5, tolerance: 0.1 } : { loai: "la" } })) };
      }, ghi))!;
    const ids = Array.from({ length: 90 }, (_, i) => `q${i}`);
    const kq = await docDapAn(svc, ids);
    expect(ghi.length).toBe(3);
    for (const g of ghi) {
      expect(header(g, "Authorization")).toBe("Bearer SERVICE");
      expect(g.url).toContain("/rest/v1/question_key?");
    }
    expect(kq.data?.size).toBe(90);
    expect(kq.data?.get("q0")).toEqual({ choice: 1 });
    expect(kq.data?.get("q1")).toEqual({ value: 2.5, tolerance: 0.1 });
    expect(kq.data?.get("q2")).toBeNull();
  });
  it("lỗi khi đọc đáp án -> trả lỗi, không trả nửa chừng", async () => {
    const svc = restDichVu({ SUPABASE_URL: "https://x.co", SUPABASE_ANON_KEY: "a", SUPABASE_SERVICE_ROLE_KEY: "s" }, gia(() => ({ status: 500, body: null })))!;
    const kq = await docDapAn(svc, ["a"]);
    expect(kq.ok).toBe(false);
    expect(kq.data).toBeNull();
  });
  it("ganDapAn gắn đúng câu, câu thiếu đáp án giữ null", () => {
    const c = (id: string): CauHoi => ({ id, kind: "mcq", stem: "x", options: ["a", "b"], difficulty: "easy", bankGroup: null, points: 1, sort: 0, key: null });
    const r = ganDapAn([c("a"), c("b")], new Map([["a", { choice: 0 }]]));
    expect(r.map((x) => x.key)).toEqual([{ choice: 0 }, null]);
  });
});

describe("moTaLoiThuThach", () => {
  const t = (k: string, p?: Record<string, string | number>) => `[${k}${p ? JSON.stringify(p) : ""}]`;
  it("thêm vị trí câu và dịch tên độ khó; mã lạ ra câu chung", () => {
    expect(moTaLoiThuThach(t, t, { code: "cau_diem_sai", params: { vi_tri: 4 } }, () => true)).toBe('[soan.loiCauSo{"vi_tri":4,"loi":"[loi.cau_diem_sai{\\"vi_tri\\":4}]"}]');
    expect(moTaLoiThuThach(t, t, { code: "ngan_hang_thieu", params: { do_kho: "hard", can: 2, co: 1 } }, () => true)).toContain("[doKho.hard]");
    expect(moTaLoiThuThach(t, t, { code: "ngan_hang_thieu", params: { do_kho: "upload", can: 1, co: 0 } }, () => true)).toContain("[loaiThuThach.MEDIA]");
    expect(moTaLoiThuThach(t, t, { code: "ma_la", params: {} }, () => false)).toBe("[loi.loi_chung]");
  });
});
