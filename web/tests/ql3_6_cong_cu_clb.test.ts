import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { docBuoi, docSo, docSuKien, soGio } from "@/lib/phan_bo/cong_cu_clb";
import { docFlash } from "@/lib/portal/dieu_huong";
import { khoaNoiDung } from "@/lib/thong_bao/du_lieu";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
const khoa = (o: object, goc = ""): string[] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === "string" ? [`${goc}${k}`] : khoa(v as object, `${goc}${k}.`))).sort();

describe("QL3..QL6", () => {
  it("số: ô trống là null, ngoài khoảng là undefined", () => {
    expect(docSo("", 600)).toBeNull();
    expect(docSo("90", 600)).toBe(90);
    for (const v of ["0", "601", "-1", "1.5", "x", "1e3"]) expect(docSo(v, 600), v).toBeUndefined();
  });

  it("nhật ký buổi: để trống được (để xoá), thời lượng sai thì từ chối", () => {
    expect(docBuoi(form({ ngay: "2026-12-01" }))).toEqual({ p_ngay: "2026-12-01", p_noi_dung: "", p_dia_diem: "", p_so_phut: null });
    expect(docBuoi(form({ ngay: "2026-12-01", so_phut: "601" }))).toBeNull();
    expect(docBuoi(form({ ngay: "mai" }))).toBeNull();
  });

  it("sự kiện cần tên và ngày; số chỗ trống là không giới hạn", () => {
    expect(docSuKien(form({ ngay: "2026-12-01" }))).toBeNull();
    const s = docSuKien(form({ ten: " Giao lưu ", ngay: "2026-12-01", chi_thanh_vien: "1" }));
    expect(s).toMatchObject({ p_ten: "Giao lưu", p_so_cho: null, p_chi_thanh_vien: true });
  });

  it("số giờ theo ngôn ngữ", () => {
    expect(soGio(90, "vi")).toBe("1,5");
    expect(soGio(90, "en")).toBe("1.5");
  });

  it("vi và en cùng khoá", () => {
    for (const k of ["buoi", "ban", "thamGia", "suKien", "hoatDong"] as const) expect(khoa(vi.hocKy[k]), k).toEqual(khoa(en.hocKy[k]));
  });

  it("mọi thông báo sau khi ghi và mọi loại thông báo đều có lời", () => {
    for (const ok of ["daGhiBuoi", "daDatBanCanSu", "daBoBanCanSu", "daGuiNhap", "daBoNhap", "daXacNhanThamGia", "daHuyXacNhan",
      "daDeXuatSuKien", "daDuyetSuKien", "daTuChoiSuKien", "daHuySuKien", "daTongKet", "daDangKySuKien", "daHuyDangKy", "daXoaBuoi"] as const) {
      expect(docFlash({ ok }), ok).toEqual({ ok, params: {} });
      expect(vi.hocKy.chiTiet[ok] && en.hocKy.chiTiet[ok], ok).toBeTruthy();
    }
    for (const k of ["ban_can_su", "nhap_thong_bao_clb", "su_kien_de_xuat", "su_kien_duyet", "su_kien_moi", "su_kien_huy"] as const) {
      expect(khoaNoiDung(k)).toBe(k);
      expect(vi.thongBao.loai[k] && en.thongBao.loai[k], k).toBeTruthy();
    }
  });

  it("lời mới không dùng dấu chấm giữa và không xưng «em»", () => {
    const s = JSON.stringify([vi.hocKy.buoi, vi.hocKy.ban, vi.hocKy.thamGia, vi.hocKy.suKien, vi.hocKy.hoatDong]);
    expect(s).not.toContain("\u00b7");
    expect(s).not.toMatch(/(^|[\s"])[Ee]m([\s".,]|$)/);
  });
});
