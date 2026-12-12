import { describe, expect, it } from "vitest";
import { ghepDauVaoXuat, type NguonXuat } from "../src/lib/hoc_ky/du_lieu";
import { dungBanMau } from "../src/lib/hoc_ky/xuat_so_nhap";
import { xuLyNhapDiem } from "../src/lib/thu_thach/api_diem";
import { kyUrlMedia } from "../src/lib/thu_thach/cham_diem";
import { banDoDiem, docCsvDiem, trangThaiDiem } from "../src/lib/thu_thach/diem";

const U1 = "11111111-1111-4111-8111-111111111111";
const cfg = { url: "https://x.supabase.co", anonKey: "anon" };
const TOKEN = "aaaa.bbbb.cccc";

describe("banDoDiem + trangThaiDiem", () => {
  it("khóa là membership:club, chỉ nhận điểm nguyên 0..10 của thử thách đã biết", () => {
    const m = banDoDiem([{ id: "t1", club_id: "c1" }], [
      { challenge_id: "t1", membership_id: "m1", final_score: 7 }, { challenge_id: "t1", membership_id: "m2", final_score: 11 },
      { challenge_id: "t1", membership_id: "m3", final_score: 6.5 }, { challenge_id: "tX", membership_id: "m4", final_score: 5 },
      { challenge_id: "t1", membership_id: "m5", final_score: 0 },
    ]);
    expect([...m.entries()]).toEqual([["m1:c1", 7], ["m5:c1", 0]]);
  });
  it("trạng thái: dưới mốc, chưa làm, đang làm, chờ chấm", () => {
    expect(trangThaiDiem(4, 5, true, true)).toBe("BELOW_PASS");
    expect(trangThaiDiem(5, 5, true, true)).toBe("GRADED");
    expect(trangThaiDiem(0, 0, true, true)).toBe("GRADED");
    expect(trangThaiDiem(null, 5, false, false)).toBe("NOT_ATTEMPTED");
    expect(trangThaiDiem(null, 5, true, false)).toBe("IN_PROGRESS");
    expect(trangThaiDiem(null, 5, true, true)).toBe("PENDING");
  });
});

describe("Sổ nhập: điểm web -> cột điểm của kiosk", () => {
  const nguon = (diem: Map<string, number>, diemDat?: Map<string, number>): NguonXuat => ({
    buoi: [{ id: "d1", term_id: "t", label: "T2", weekday: 1 }],
    clb: [{ id: "c1", term_id: "t", day_id: "d1", name: "Toán", description: null, type: "SELECTIVE", capacity: 3, room_capacity: null, min_members: null, max_groups: null, approved: true, setup_answers: { diem_san: 2 } } as never],
    hocSinh: [1, 2, 3].map((i) => ({ id: `m${i}`, user_id: `u${i}`, student_code: `S00${i}`, class_name: "10A" })),
    ten: new Map(), phieu: [1, 2, 3].map((i) => ({ id: `r${i}`, membership_id: `m${i}` })),
    nguyenVong: [1, 2, 3].map((i) => ({ registration_id: `r${i}`, day_id: "d1", club_id: "c1", rank: 1 })), huyChuong: [], diem, diemDat,
  });
  it("có điểm (kể cả dưới mốc) = đã thi và giữ nguyên số; không có điểm = không thi (trống)", () => {
    const r = dungBanMau(ghepDauVaoXuat(nguon(new Map([["m1:c1", 3], ["m2:c1", 9]]), new Map([["c1", 5]]))));
    const nv = Object.fromEntries(r.hocSinh.map((h) => [h.ma, h.nv[0]]));
    expect(nv.S001).toMatchObject({ thi: true, diem: 3 });       // BELOW_PASS: điểm thật, kiosk tự áp điểm sàn
    expect(nv.S002).toMatchObject({ thi: true, diem: 9 });
    expect(nv.S003).toMatchObject({ thi: false, diem: null });   // NOT_ATTEMPTED
  });
  it("điểm sàn xuất ra lấy từ pass_mark của thử thách khi có, nếu không thì setup_answers", () => {
    expect(dungBanMau(ghepDauVaoXuat(nguon(new Map(), new Map([["c1", 6]])))).clb[0].diemSan).toBe(6);
    expect(dungBanMau(ghepDauVaoXuat(nguon(new Map()))).clb[0].diemSan).toBe(2);
  });
});

describe("docCsvDiem", () => {
  it("đọc tiêu đề tiếng Anh, dấu phẩy, bỏ dòng trống, số dòng tính theo tệp", () => {
    const r = docCsvDiem("student_code,club,score\nS001,Toán,7\n\nS002,\"Lập trình, nâng cao\",10\n");
    expect(r).toEqual({ ok: true, rows: [{ line: 2, student_code: "S001", club: "Toán", score: "7" }, { line: 4, student_code: "S002", club: "Lập trình, nâng cao", score: "10" }] });
  });
  it("tiêu đề tiếng Việt, dấu chấm phẩy, BOM và CRLF", () => {
    const r = docCsvDiem("﻿Mã học sinh;CLB;Điểm\r\nS001;Toán;7\r\n");
    expect(r).toEqual({ ok: true, rows: [{ line: 2, student_code: "S001", club: "Toán", score: "7" }] });
  });
  it("tab, và cột thừa bị bỏ qua", () => {
    const r = docCsvDiem("note\tscore\tclub\tstudent_code\nx\t8\tToán\tS009");
    expect(r).toEqual({ ok: true, rows: [{ line: 2, student_code: "S009", club: "Toán", score: "8" }] });
  });
  it("thiếu cột, rỗng, không có dòng dữ liệu, quá nhiều dòng", () => {
    for (const van of ["student_code,club\nS1,A", "", "\n\n", "student_code,club,score\n"]) {
      const r = docCsvDiem(van);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.loi.code).toBe("csv_khong_hop_le");
    }
    const nhieu = "student_code,club,score\n" + Array.from({ length: 5001 }, (_, i) => `S${i},A,1`).join("\n");
    const r = docCsvDiem(nhieu);
    expect(r.ok === false && r.loi.params.ly_do).toBe("qua_nhieu_dong");
  });
});

describe("xuLyNhapDiem (cầu nối CSV)", () => {
  const dong = { line: 2, student_code: "S001", club: "Toán", score: "7" };
  const fetchGia = (body: unknown, status = 200) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
  it("gọi nhap_diem_csv bằng token của người gọi với đúng tham số, trả nguyên kết quả SQL", async () => {
    let thay: { url: string; body: string; auth: string } | null = null;
    const goi = (async (url: string, init: RequestInit) => {
      thay = { url, body: String(init.body), auth: (init.headers as Record<string, string>).Authorization };
      return new Response(JSON.stringify({ ok: true, data: { n_ok: 1, n_error: 0, committed: false, rows: [] }, errors: [] }));
    }) as unknown as typeof fetch;
    const r = await xuLyNhapDiem(JSON.stringify({ term: U1, commit: false, rows: [dong] }), cfg, TOKEN, goi);
    expect(r.status).toBe(200);
    expect(r.body.ok).toBe(true);
    expect(thay!.url).toBe("https://x.supabase.co/rest/v1/rpc/nhap_diem_csv");
    expect(thay!.auth).toBe(`Bearer ${TOKEN}`);
    expect(JSON.parse(thay!.body)).toEqual({ p_term: U1, p_rows: [dong], p_commit: false });
  });
  it("từ chối thân sai trước khi gọi mạng", async () => {
    const khongGoi = (async () => { throw new Error("không được gọi mạng"); }) as unknown as typeof fetch;
    for (const than of ["không phải json", JSON.stringify({ term: "x", commit: false, rows: [dong] }), JSON.stringify({ term: U1, commit: "yes", rows: [dong] }),
      JSON.stringify({ term: U1, commit: true, rows: [] }), JSON.stringify({ term: U1, commit: true, rows: [{ ...dong, score: 7 }] }),
      JSON.stringify({ term: U1, commit: true, rows: [{ ...dong, line: -1 }] })]) {
      const r = await xuLyNhapDiem(than, cfg, TOKEN, khongGoi);
      expect(r.status).toBe(400);
      expect(r.body.errors[0].code).toBe("csv_khong_hop_le");
    }
    expect((await xuLyNhapDiem("x".repeat(1_300_000), cfg, TOKEN, khongGoi)).status).toBe(413);
  });
  it("lỗi nghiệp vụ của SQL đi qua nguyên vẹn (200), 401 khi hết phiên", async () => {
    const sql = { ok: false, data: { n_ok: 0, n_error: 1, committed: false, rows: [] }, errors: [{ code: "csv_co_loi", params: { so_loi: 1 } }] };
    const r = await xuLyNhapDiem(JSON.stringify({ term: U1, commit: true, rows: [dong] }), cfg, TOKEN, fetchGia(sql));
    expect(r.status).toBe(200);
    expect(r.body.errors[0].code).toBe("csv_co_loi");
    expect(r.body.data).toEqual(sql.data);
    const r401 = await xuLyNhapDiem(JSON.stringify({ term: U1, commit: true, rows: [dong] }), cfg, TOKEN, fetchGia({}, 401));
    expect(r401.status).toBe(401);
  });
});

describe("kyUrlMedia", () => {
  const A = "11111111-1111-4111-8111-111111111111";
  const duong = `${A}/${A}/clip.mp4`;
  it("hỏi kho riêng bằng token người chấm, trả URL tuyệt đối", async () => {
    let thay = "";
    const goi = (async (url: string, init: RequestInit) => {
      thay = `${url} ${(init.headers as Record<string, string>).Authorization}`;
      return new Response(JSON.stringify({ signedURL: "/object/sign/challenge-media/x?token=t" }));
    }) as unknown as typeof fetch;
    const u = await kyUrlMedia(cfg, TOKEN, duong, goi);
    expect(u).toBe("https://x.supabase.co/storage/v1/object/sign/challenge-media/x?token=t");
    expect(thay).toBe(`https://x.supabase.co/storage/v1/object/sign/challenge-media/${duong} Bearer ${TOKEN}`);
  });
  it("đường dẫn lạ, kho từ chối hay mạng hỏng thì null (không ném lỗi)", async () => {
    const khong = (async () => { throw new Error("không gọi"); }) as unknown as typeof fetch;
    for (const d of ["../etc/passwd", `${A}/${A}/../x`, "abc", `${A}/${A}/a b.mp4`]) expect(await kyUrlMedia(cfg, TOKEN, d, khong)).toBeNull();
    expect(await kyUrlMedia(cfg, TOKEN, duong, (async () => new Response("{}", { status: 403 })) as unknown as typeof fetch)).toBeNull();
    expect(await kyUrlMedia(cfg, TOKEN, duong, (async () => { throw new Error("mạng"); }) as unknown as typeof fetch)).toBeNull();
  });
});
