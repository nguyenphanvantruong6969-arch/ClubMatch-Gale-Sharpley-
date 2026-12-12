import { describe, expect, it } from "vitest";
import { choHienTai, choTrong, conHieuLuc, moChoGiaiDoan, trangThaiHien } from "@/lib/phan_bo/danh_sach_cho";
import { docFlash } from "@/lib/portal/dieu_huong";
import { khoaNoiDung, LOAI_BIET } from "@/lib/thong_bao/du_lieu";

const BAY = new Date("2026-12-20T10:00:00Z");

describe("C6 danh sách chờ", () => {
  it("lời mời còn hiệu lực chỉ khi đang chờ và chưa quá 48 giờ", () => {
    expect(conHieuLuc({ trang_thai: "cho", het_luc: "2026-12-20T10:00:01Z" }, BAY)).toBe(true);
    expect(conHieuLuc({ trang_thai: "cho", het_luc: "2026-12-20T10:00:00Z" }, BAY)).toBe(false);
    expect(conHieuLuc({ trang_thai: "nhan", het_luc: "2026-12-21T10:00:00Z" }, BAY)).toBe(false);
    expect(conHieuLuc({ trang_thai: "cho", het_luc: "khong-phai-ngay" }, BAY)).toBe(false);
  });

  it("lời mời quá hạn hiện là hết hạn dù cron chưa đánh dấu", () => {
    expect(trangThaiHien({ trang_thai: "cho", het_luc: "2026-12-19T10:00:00Z" }, BAY)).toBe("het_han");
    expect(trangThaiHien({ trang_thai: "tu_choi", het_luc: "2026-12-19T10:00:00Z" }, BAY)).toBe("tu_choi");
  });

  it("chỗ hiện tại lấy thay đổi mới nhất của mỗi buổi", () => {
    const m = choHienTai(
      [{ day_id: "d1", club_id: "A" }, { day_id: "d2", club_id: null }, { day_id: "d3", club_id: "C" }],
      [
        { id: 2, day_id: "d1", club_id: "B", ly_do: "nhan_loi_moi", at: "" },
        { id: 1, day_id: "d1", club_id: null, ly_do: "tra_cho", at: "" },
        { id: 3, day_id: "d2", club_id: "D", ly_do: "nhan_loi_moi", at: "" },
        { id: 4, day_id: "d3", club_id: null, ly_do: "tra_cho", at: "" },
      ],
    );
    expect(Object.fromEntries(m)).toEqual({ d1: "B", d2: "D", d3: null });
  });

  it("chỗ trống không âm", () => {
    expect(choTrong({ capacity: 5, dang_giu: 3, moi_mo: 1 })).toBe(1);
    expect(choTrong({ capacity: 2, dang_giu: 3, moi_mo: 0 })).toBe(0);
  });

  it("chỉ mở sau công bố đến trước lưu trữ", () => {
    expect(["DRAFT", "ALLOCATED", "PUBLISHED", "APPEAL", "MONITORING", "ARCHIVED"].filter(moChoGiaiDoan))
      .toEqual(["PUBLISHED", "APPEAL", "MONITORING"]);
  });

  it("flash và loại thông báo mới được nhận", () => {
    for (const ok of ["daNhanLoiMoi", "daTuChoiLoiMoi", "daTraCho", "daMoiTiepTheo"]) expect(docFlash({ ok })).toEqual({ ok, params: {} });
    expect(LOAI_BIET).toContain("moi_vao_clb");
    expect(khoaNoiDung("moi_vao_clb")).toBe("moi_vao_clb");
  });
});
