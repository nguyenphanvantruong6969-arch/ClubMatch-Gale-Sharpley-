import { describe, expect, it } from "vitest";
import vi from "../messages/vi.json";

// PX3 (cập nhật PX3-FIX1, Truong 2026-12-21: «đổi "em" thành từ trung tính về tuổi»): xưng hô trung tính "bạn" với người dùng,
// "học sinh" khi nói về người khác; "nguyện vọng" cho thứ tự mong muốn.
const flat = (o: unknown): string[] => (typeof o === "string" ? [o] : o && typeof o === "object" ? Object.values(o).flatMap(flat) : []);

describe("PX3: từ vựng tiếng Việt", () => {
  it("không còn xưng «em» với người dùng ở bất kỳ chuỗi nào (chỉ còn «trẻ em» là thuật ngữ pháp lý)", () => {
    for (const s of flat(vi)) expect(s.replace(/[Tt]rẻ em|\{em\}/g, ""), s.slice(0, 60)).not.toMatch(/(?<![\wÀ-ỹ])[Ee]m(?![\wÀ-ỹ])/);
  });
  it("trang kết quả và thông báo gửi học sinh gọi là «bạn»", () => {
    expect(vi.ketQua.lede).toMatch(/\bbạn\b/);
    const l = vi.thongBao.loai as Record<string, string>;
    for (const k of ["nhac_dang_ky", "khieu_nai_tra_loi", "vong_2_ket_qua", "phu_huynh_lien_ket", "phu_huynh_bo_lien_ket"]) expect(l[k]).toMatch(/\bbạn\b/);
  });
  it("thứ tự mong muốn là nguyện vọng, không phải lựa chọn", () => {
    expect(vi.ketQua.cacLuaChonKhac).toBe("Các nguyện vọng khác của bạn");
    expect(flat(vi.ketQua).join(" ")).not.toContain("lựa chọn");
    expect(vi.dongY.loi.khong_luu_duoc).not.toContain("lựa chọn");
  });
  it("tên đúng là Gale–Shapley", () => {
    expect(JSON.stringify(vi)).not.toMatch(/Gale-Sharpley|Gale Shapley/);
  });
});

// PX10: đợt đổi «em» → «bạn» từng làm vài câu của giáo viên / quản trị gọi nhầm học sinh là «bạn».
const lay = (o: unknown, k: string) => k.split(".").reduce<unknown>((x, p) => (x as Record<string, unknown>)?.[p], o) as string;
describe("PX10: gọi đúng người", () => {
  it.each([
    "hocKy.chiTiet.daTraChoDoVang", "hocKy.chiTiet.daDoiChoTay", "hocKy.chiTiet.daBoChoTay", "hocKy.chiTiet.daYeuCauXoa", "hocKy.chiTiet.daHuyXoa",
    "hocKy.lyDoLoai.co_gioi_han_can_ky_nang", "hocKy.cho.lede", "hocKy.doiTay.lede", "hocKy.doiTay.lienKetMoTa", "hocKy.loi.da_o_clb_nay",
    "thuThach.ds.lede", "thuThach.cd.diemDatHint", "thuThach.cd.coCauHint", "thuThach.cd.nguongNhanhHint", "thuThach.cau.nhomHint", "thuThach.kq.ghiChuSoNhap",
    "diemDanh.traChoMoTa", "chuNhiem.chiChuaNop", "xoaDuLieu.lede", "xoaDuLieu.buoc1", "xoaDuLieu.buoc3", "bs2.admin.congBoGhiChu", "bs2.admin.doiClb.thamSo",
  ])("%s nói với thầy cô về «học sinh», không gọi học sinh là «bạn»", (k) => {
    expect(lay(vi, k)).toMatch(/học sinh/i);
    expect(lay(vi, k)).not.toMatch(/(?<![\wÀ-ỹ])bạn(?![\wÀ-ỹ])/i);
  });
  it("không còn «thầy/cô», tên pha bằng tiếng Anh, hay «phúc khảo» (pha tên là «Khiếu nại»)", () => {
    for (const s of flat(vi)) expect(s, s.slice(0, 60)).not.toMatch(/thầy\/cô|MONITORING|phúc khảo/i);
  });
  it("chính tả thống nhất «khoá, xoá, huỷ, uỷ» (trừ văn bản pháp lý chờ luật sư)", () => {
    const con = Object.entries(vi).filter(([k]) => !["privacy", "terms", "thoaThuan"].includes(k));
    for (const s of con.flatMap(([, v]) => flat(v))) expect(s, s.slice(0, 60)).not.toMatch(/(óa|ỏa|òa|ủy|ùy)(?![\wÀ-ỹ])/i);
  });
});
