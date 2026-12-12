import { describe, expect, it } from "vitest";
import { docCaiDat, docCauHoi, ngayGioTuO, oTuNgayGio } from "../src/lib/thu_thach/form";
import { kiemTraCau } from "../src/lib/thu_thach/ngan_hang";

const bieuMau = (o: Record<string, string>) => ({ get: (k: string) => (k in o ? o[k] : null) });

describe("ngày giờ (giờ Việt Nam)", () => {
  it("đổi qua lại không lệch", () => {
    expect(ngayGioTuO("2026-12-10T08:30")).toBe("2026-12-10T08:30:00+07:00");
    expect(oTuNgayGio("2026-12-10T01:30:00Z")).toBe("2026-12-10T08:30");
    expect(oTuNgayGio(ngayGioTuO("2026-01-01T00:00"))).toBe("2026-01-01T00:00");
    expect(oTuNgayGio("2026-12-10T08:30:00+07:00")).toBe("2026-12-10T08:30");
  });
  it.each(["", "2026-12-10", "2026-12-10 08:30", "2026-02-30T08:30", "2026-13-01T08:30", "2026-12-10T25:00", "abc"])("%j bị từ chối", (s) => expect(ngayGioTuO(s)).toBeNull());
  it("rỗng/null -> chuỗi rỗng", () => {
    expect(oTuNgayGio(null)).toBe("");
    expect(oTuNgayGio("khong phai ngay")).toBe("");
  });
});

const tot = { kind: "QUIZ", title: " Thử ", phut: "10", moiCau: "60", diemDat: "5", mo: "2026-12-10T08:00", dong: "2026-12-12T20:00", mixDe: "4", mixVua: "4", mixKho: "2", buoiDau: "co", nguongNhanh: "3" };

describe("docCaiDat", () => {
  it("biểu mẫu tốt -> số giây, ISO có múi giờ, cơ cấu, ngưỡng mili giây", () => {
    const r = docCaiDat(bieuMau(tot));
    expect(r.ok).toBe(true);
    expect(r.data).toEqual({
      kind: "QUIZ", title: "Thử", duration_sec: 600, per_question_sec: 60, pass_mark: 5, opens_at: "2026-12-10T08:00:00+07:00", closes_at: "2026-12-12T20:00:00+07:00",
      mix: { easy: 4, medium: 4, hard: 2 }, first_session_check: true, fast_threshold_ms: 3000,
    });
  });
  it("sửa: loại lấy từ thử thách đã có, không tin biểu mẫu; ngưỡng rỗng = tự tính", () => {
    const r = docCaiDat(bieuMau({ ...tot, kind: "MEDIA", nguongNhanh: "", buoiDau: "khong" }), "QUIZ");
    expect(r.data?.kind).toBe("QUIZ");
    expect(r.data?.fast_threshold_ms).toBeNull();
    expect(r.data?.first_session_check).toBe(false);
  });
  it.each<[string, Record<string, string>, string]>([
    ["thiếu loại", { kind: "" }, "loai_thu_thach_sai"], ["loại lạ", { kind: "X" }, "loai_thu_thach_sai"],
    ["thời gian trống", { phut: "" }, "thoi_luong_sai"], ["thời gian 0", { phut: "0" }, "thoi_luong_sai"], ["thời gian 121", { phut: "121" }, "thoi_luong_sai"],
    ["giới hạn câu 4", { moiCau: "4" }, "gioi_han_cau_sai"], ["giới hạn câu thập phân", { moiCau: "60.5" }, "gioi_han_cau_sai"],
    ["điểm đạt 11", { diemDat: "11" }, "diem_dat_sai"], ["điểm đạt âm", { diemDat: "-1" }, "diem_dat_sai"], ["điểm đạt trống", { diemDat: "" }, "diem_dat_sai"],
    ["thiếu giờ mở", { mo: "" }, "cua_so_sai"], ["đóng trước mở", { dong: "2026-12-09T08:00" }, "cua_so_sai"], ["đóng bằng mở", { dong: "2026-12-10T08:00" }, "cua_so_sai"],
    ["ngày không có thật", { dong: "2026-02-30T08:00" }, "cua_so_sai"],
    ["cơ cấu tổng 0", { mixDe: "0", mixVua: "0", mixKho: "0" }, "co_cau_sai"], ["cơ cấu âm", { mixDe: "-1" }, "co_cau_sai"], ["cơ cấu thập phân", { mixKho: "1.5" }, "co_cau_sai"],
    ["ngưỡng âm", { nguongNhanh: "-1" }, "nguong_nhanh_sai"], ["ngưỡng quá lớn", { nguongNhanh: "601" }, "nguong_nhanh_sai"], ["ngưỡng chữ", { nguongNhanh: "abc" }, "nguong_nhanh_sai"],
  ])("sai: %s", (_ten, doi, ma) => {
    const r = docCaiDat(bieuMau({ ...tot, ...doi }));
    expect(r.ok).toBe(false);
    expect(r.loi.map((l) => l.code)).toContain(ma);
  });
  it("MEDIA không cần cơ cấu độ khó", () => {
    const r = docCaiDat(bieuMau({ ...tot, kind: "MEDIA", mixDe: "", mixVua: "", mixKho: "" }));
    expect(r.ok).toBe(true);
  });
});

describe("docCauHoi", () => {
  const mcq = { kind: "mcq", stem: " Câu? ", doKho: "hard", nhom: "G1", diem: "2", sort: "3", dapAn0: "a", dapAn1: "", dapAn2: "c", dapAn3: "d", dapAn4: "", dapAn5: "", dung: "2" };
  it("bỏ ô trống và đổi chỉ số đáp án đúng theo vị trí SAU khi bỏ", () => {
    const c = docCauHoi(bieuMau(mcq));
    expect(c.options).toEqual(["a", "c", "d"]);
    expect(c.key).toEqual({ choice: 1 });                 // ô 2 ("c") là lựa chọn thứ hai sau khi bỏ ô trống
    expect(kiemTraCau(c)).toEqual([]);
  });
  it("đáp án đúng trỏ vào ô trống -> thiếu đáp án đúng (không đoán)", () => {
    const c = docCauHoi(bieuMau({ ...mcq, dung: "1" }));
    expect(kiemTraCau(c).map((l) => l.code)).toContain("cau_thieu_dap_an_dung");
  });
  it("không chọn đáp án đúng -> lỗi", () => {
    const khong: Record<string, string> = { ...mcq };
    delete khong.dung;
    expect(kiemTraCau(docCauHoi(bieuMau(khong))).map((l) => l.code)).toContain("cau_thieu_dap_an_dung");
  });
  it("điền số: sai số trống = 0, chữ -> lỗi", () => {
    const c = docCauHoi(bieuMau({ kind: "numeric", stem: "Tính", doKho: "easy", diem: "1", giaTri: "3.5", saiSo: "" }));
    expect(c.key).toEqual({ value: 3.5, tolerance: 0 });
    expect(kiemTraCau(c)).toEqual([]);
    expect(kiemTraCau(docCauHoi(bieuMau({ kind: "numeric", stem: "T", doKho: "easy", diem: "1", giaTri: "abc" }))).map((l) => l.code)).toContain("cau_dap_an_so_sai");
  });
  it("nhóm sai dạng không bị sửa lặng lẽ mà bị báo", () => {
    expect(kiemTraCau(docCauHoi(bieuMau({ ...mcq, nhom: "a b" }))).map((l) => l.code)).toContain("cau_nhom_sai");
  });
  it("điểm hoặc độ khó trống bị báo", () => {
    const l = kiemTraCau(docCauHoi(bieuMau({ ...mcq, diem: "", doKho: "" }))).map((x) => x.code);
    expect(l).toContain("cau_diem_sai");
    expect(l).toContain("cau_do_kho_sai");
  });
  it("id được giữ khi sửa", () => expect(docCauHoi(bieuMau({ ...mcq, id: "q-1" })).id).toBe("q-1"));
});
