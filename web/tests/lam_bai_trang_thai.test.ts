import { describe, expect, it } from "vitest";
import {
  cauHienTai, conLaiCauGiay, conLaiGiay, docSo, gioVn, kiemTraTep, laLoiKetThuc, laLoiTamThoi, loaiMedia, moTaConLai, tenTepKho, thanTraLoi, tinhLech,
  type CauLamBai, type DeThi,
} from "../src/lib/lam_bai/trang_thai";

const cau = (id: string, kind: CauLamBai["kind"], extra: Partial<CauLamBai> = {}): CauLamBai => ({
  id, kind, points: 1, body: { stem: "x", options: kind === "mcq" ? [{ id: 2, text: "c" }, { id: 0, text: "a" }, { id: 1, text: "b" }] : undefined },
  response: null, timed_out: false, answered: false, ...extra,
});
const de = (extra: Partial<DeThi> = {}): DeThi => ({
  attempt_id: "a", challenge_id: "c", attempt_no: 1, kind: "QUIZ", started_at: "2026-12-10T01:00:00Z", deadline_at: "2026-12-10T01:10:00Z", submitted_at: null,
  per_question_sec: 60, current_question_id: "q2", current_question_started_at: "2026-12-10T01:03:00Z", server_now: "2026-12-10T01:03:20Z",
  questions: [cau("q1", "mcq", { answered: true }), cau("q2", "numeric"), cau("q3", "mcq")], ...extra,
});

describe("đồng hồ theo giờ máy chủ", () => {
  it("lệch giữa máy chủ và máy học sinh được bù: máy học sinh nhanh 5 phút vẫn thấy đúng giờ còn lại", () => {
    const clientNow = Date.parse("2026-12-10T01:08:20Z");              // máy học sinh chạy nhanh 5 phút
    const lech = tinhLech("2026-12-10T01:03:20Z", clientNow);
    expect(lech).toBe(-5 * 60_000);
    expect(conLaiGiay("2026-12-10T01:10:00Z", lech, clientNow)).toBe(400);
    expect(conLaiGiay("2026-12-10T01:10:00Z", lech, clientNow + 400_000)).toBe(0);
    expect(conLaiGiay("2026-12-10T01:10:00Z", lech, clientNow + 999_000)).toBe(0);       // không âm
  });
  it("giờ hỏng -> lệch 0 và còn 0 giây, không NaN", () => {
    expect(tinhLech("khong phai gio", 123)).toBe(0);
    expect(conLaiGiay("khong phai gio", 0, 0)).toBe(0);
  });
  it("moTaConLai làm tròn lên phút, dưới 1 phút và hết giờ riêng", () => {
    expect(moTaConLai(601)).toEqual({ loai: "phut", phut: 11 });
    expect(moTaConLai(60)).toEqual({ loai: "phut", phut: 1 });
    expect(moTaConLai(59)).toEqual({ loai: "duoi1", phut: 0 });
    expect(moTaConLai(0)).toEqual({ loai: "het", phut: 0 });
    expect(moTaConLai(-5).loai).toBe("het");
  });
  it("gioVn hiện giờ Việt Nam cố định", () => {
    expect(gioVn("2026-12-10T01:30:00Z")).toBe("08:30");
    expect(gioVn("2026-12-10T20:00:00Z")).toBe("03:00");
    expect(gioVn("x")).toBe("");
  });
  it("giới hạn câu: còn lại theo giờ máy chủ; MEDIA không giới hạn theo câu", () => {
    const d = de();
    const now = Date.parse("2026-12-10T01:03:20Z");
    expect(conLaiCauGiay(d, 0, now)).toBe(40);
    expect(conLaiCauGiay(d, 0, now + 45_000)).toBe(-5);
    expect(conLaiCauGiay(de({ per_question_sec: null }), 0, now)).toBeNull();
    expect(conLaiCauGiay(de({ current_question_started_at: null }), 0, now)).toBeNull();
  });
});

describe("cauHienTai", () => {
  it("lấy đúng câu mà máy chủ báo; hết câu thì null", () => {
    expect(cauHienTai(de())?.id).toBe("q2");
    expect(cauHienTai(de({ current_question_id: null }))).toBeNull();
    expect(cauHienTai(de({ current_question_id: "khong-co" }))).toBeNull();
  });
});

describe("docSo", () => {
  it.each([["3", 3], [" 3,5 ", 3.5], ["-0.25", -0.25], [".5", 0.5], ["1e3", 1000], ["+7", 7], ["0", 0]])("%j -> %s", (s, v) => expect(docSo(s)).toBe(v));
  it.each(["", " ", "abc", "1,2,3", "Infinity", "NaN", "1e999", "0x10", "3 4", "--1", "1.2.3", "١٢"])("%j -> null", (s) => expect(docSo(s)).toBeNull());
});

describe("thanTraLoi", () => {
  it("trắc nghiệm: gửi chỉ số GỐC của lựa chọn, từ chối chỉ số không có trong câu", () => {
    const q = cau("q", "mcq");
    expect(thanTraLoi(q, { choice: 0 })).toEqual({ choice: 0 });
    expect(thanTraLoi(q, { choice: 2 })).toEqual({ choice: 2 });
    expect(thanTraLoi(q, { choice: 7 })).toBeNull();
    expect(thanTraLoi(q, { choice: null })).toBeNull();
    expect(thanTraLoi(q, {})).toBeNull();
  });
  it("điền số: dấu phẩy Việt, rỗng thì chưa trả lời được", () => {
    const q = cau("q", "numeric");
    expect(thanTraLoi(q, { so: "3,5" })).toEqual({ value: 3.5 });
    expect(thanTraLoi(q, { so: "" })).toBeNull();
    expect(thanTraLoi(q, { so: "abc" })).toBeNull();
  });
  it("upload: cần đã tải xong", () => {
    const q = cau("q", "upload");
    expect(thanTraLoi(q, {})).toBeNull();
    expect(thanTraLoi(q, { media: { path: "a/b/c.mp4", media: "video", duration_s: 5 } })).toEqual({ path: "a/b/c.mp4", media: "video", duration_s: 5 });
  });
  it("thân trả lời không bao giờ chứa trường lạ từ nhập liệu", () => {
    expect(JSON.stringify(thanTraLoi(cau("q", "mcq"), { choice: 1, so: "9" } as never))).toBe('{"choice":1}');
  });
});

describe("kiemTraTep", () => {
  const t = (size: number, type: string) => ({ size, type, name: "x" });
  it("hợp lệ", () => {
    expect(kiemTraTep(t(5_000_000, "video/mp4"), 12)).toBeNull();
    expect(kiemTraTep(t(5_000_000, "video/quicktime"), 30)).toBeNull();
    expect(kiemTraTep(t(2_000_000, "image/jpeg"), null)).toBeNull();
    expect(kiemTraTep(t(31_457_280, "video/webm"), 1)).toBeNull();
  });
  it.each<[string, { size: number; type: string; name: string }, number | null, string]>([
    ["quá lớn", { size: 31_457_281, type: "video/mp4", name: "x" }, 5, "media_qua_lon"],
    ["dài 30,5 giây", { size: 1000, type: "video/mp4", name: "x" }, 30.5, "media_qua_dai"],
    ["video không biết thời lượng", { size: 1000, type: "video/mp4", name: "x" }, null, "media_khong_hop_le"],
    ["video thời lượng NaN", { size: 1000, type: "video/mp4", name: "x" }, Number.NaN, "media_khong_hop_le"],
    ["video thời lượng 0", { size: 1000, type: "video/mp4", name: "x" }, 0, "media_khong_hop_le"],
    ["PDF", { size: 1000, type: "application/pdf", name: "x" }, null, "media_khong_hop_le"],
    ["HTML", { size: 1000, type: "text/html", name: "x" }, null, "media_khong_hop_le"],
    ["MIME rỗng", { size: 1000, type: "", name: "x" }, null, "media_khong_hop_le"],
    ["tệp rỗng", { size: 0, type: "image/png", name: "x" }, null, "media_khong_hop_le"],
  ])("%s", (_ten, tep, giay, ma) => expect(kiemTraTep(tep, giay)?.code).toBe(ma));
});

describe("tên tệp trong kho", () => {
  it("ngẫu nhiên, ký tự an toàn, đuôi theo MIME; MIME lạ hoặc hạt giống quá ngắn bị từ chối", () => {
    expect(tenTepKho("video/mp4", "ab12CD34-ef56/../x")).toBe("ab12CD34ef56x.mp4");
    expect(tenTepKho("image/jpeg", "abcdefgh12")).toMatch(/^[A-Za-z0-9]+\.jpg$/);
    expect(tenTepKho("application/pdf", "abcdefgh12")).toBeNull();
    expect(tenTepKho("video/mp4", "ab")).toBeNull();
    expect(tenTepKho("video/mp4", "../../../..")).toBeNull();
  });
  it("loaiMedia", () => {
    expect(loaiMedia("video/webm")).toBe("video");
    expect(loaiMedia("image/heic")).toBe("photo");
  });
});

describe("phân loại lỗi", () => {
  it("lỗi tạm thời giữ màn hình; lỗi kết thúc chuyển trạng thái", () => {
    expect(laLoiTamThoi({ code: "khong_ket_noi", params: {} })).toBe(true);
    expect(laLoiTamThoi({ code: "het_gio", params: {} })).toBe(false);
    for (const c of ["het_gio", "da_nop", "qua_han_nop"]) expect(laLoiKetThuc({ code: c, params: {} })).toBe(true);
    expect(laLoiKetThuc({ code: "sai_thu_tu", params: {} })).toBe(false);
  });
});

import { apDungKetQuaLuu, manHinhTuDe, tienDo } from "../src/lib/lam_bai/trang_thai";

describe("chuyển trạng thái sau khi lưu", () => {
  it("lưu câu thường: câu kế do máy chủ chỉ, giờ bắt đầu câu kế = giờ máy chủ", () => {
    const d = de();
    const r = apDungKetQuaLuu(d, "q2", { value: 4 }, { answered: 2, total: 3, next_question_id: "q3", timed_out: false, fast: false, server_now: "2026-12-10T01:03:45Z" });
    expect(r.current_question_id).toBe("q3");
    expect(r.current_question_started_at).toBe("2026-12-10T01:03:45Z");
    expect(r.questions.find((q) => q.id === "q2")).toMatchObject({ answered: true, timed_out: false, response: { value: 4 } });
    expect(d.questions.find((q) => q.id === "q2")?.answered).toBe(false);            // không đổi bản gốc
    expect(tienDo(r)).toEqual({ xong: 2, tong: 3 });
    expect(manHinhTuDe(r)).toBe("dangLam");
  });
  it("hết giờ câu: câu đó là bỏ trống, không giữ phản hồi", () => {
    const r = apDungKetQuaLuu(de(), "q2", { value: 4 }, { answered: 2, total: 3, next_question_id: "q3", timed_out: true, fast: false, server_now: "2026-12-10T01:04:30Z" });
    expect(r.questions.find((q) => q.id === "q2")).toMatchObject({ answered: true, timed_out: true, response: null });
  });
  it("câu cuối: không còn câu kế, màn hình xác nhận nộp", () => {
    const r = apDungKetQuaLuu(de({ current_question_id: "q3" }), "q3", { choice: 1 }, { answered: 3, total: 3, next_question_id: null, timed_out: false, fast: true, server_now: "2026-12-10T01:05:00Z" });
    expect(r.current_question_id).toBeNull();
    expect(r.current_question_started_at).toBeNull();
    expect(manHinhTuDe(r)).toBe("xacNhan");
  });
  it("đã nộp luôn là màn hình đã nộp", () => {
    expect(manHinhTuDe(de({ submitted_at: "2026-12-10T01:09:00Z", current_question_id: null }))).toBe("daNop");
    expect(manHinhTuDe(de({ submitted_at: "2026-12-10T01:09:00Z" }))).toBe("daNop");
  });
});
