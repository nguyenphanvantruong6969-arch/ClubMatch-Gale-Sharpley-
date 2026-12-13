import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { chuanHoaTenCot, docDanhSach, tachCsv, TOI_DA_DONG } from "../src/lib/thanh_vien/csv";
import { chuanHoaMaMoi, chuanHoaTenMien, hetHanSau, maHetHieuLuc } from "../src/lib/thanh_vien/du_lieu";
import { docFlash } from "../src/lib/portal/dieu_huong";

describe("A7: đọc CSV danh sách học sinh", () => {
  it("chuẩn hoá tên cột có dấu", () => {
    expect(chuanHoaTenCot("Mã học sinh")).toBe("ma_hoc_sinh");
    expect(chuanHoaTenCot(" Họ và tên ")).toBe("ho_va_ten");
    expect(chuanHoaTenCot("E-mail")).toBe("e_mail");
  });
  it("tách ngoặc kép, dấu phẩy và xuống dòng trong ô", () => {
    expect(tachCsv('a,"b,c","d""e"\n1,"x\ny",3\n', ",")).toEqual([["a", "b,c", 'd"e'], ["1", "x\ny", "3"]]);
  });
  it("đọc tệp Excel tiếng Việt: BOM, chấm phẩy, CRLF, tiêu đề có dấu", () => {
    const kq = docDanhSach("﻿Họ tên;Email;Lớp;Mã HS\r\nAn;AN@Truong.edu.vn;10A1;HS001\r\nBình;binh@truong.edu.vn;10A2;\r\n");
    expect(kq.loiTep).toBeNull();
    expect(kq.loi).toEqual([]);
    expect(kq.rows).toEqual([
      { email: "an@truong.edu.vn", full_name: "An", class_name: "10A1", student_code: "HS001" },
      { email: "binh@truong.edu.vn", full_name: "Bình", class_name: "10A2", student_code: "" },
    ]);
    expect(kq.cot).toEqual({ email: "Email", full_name: "Họ tên", class_name: "Lớp", student_code: "Mã HS" });
  });
  it("tab cũng được (dán từ Google Sheets), bỏ dòng trống cuối", () => {
    const kq = docDanhSach("email\tname\na@b.co\tA\n\n");
    expect(kq.rows.map((r) => r.email)).toEqual(["a@b.co"]);
  });
  it("lỗi từng dòng: email sai, trùng email, trùng mã, mã sai, quá dài", () => {
    const kq = docDanhSach(
      ["email,ho_ten,lop,ma_hoc_sinh", "khong-phai-email,A,,", "a@b.co,B,,M1", "A@B.co,C,,M2", "c@b.co,D,,M1", "d@b.co,E,,co dau cach", `e@b.co,${"x".repeat(201)},${"y".repeat(65)},`].join("\n"),
    );
    expect(kq.loi).toEqual([
      { dong: 1, code: "email_sai" },
      { dong: 3, code: "trung_email_trong_tep" },
      { dong: 4, code: "trung_ma_trong_tep", ma: "M1" },
      { dong: 5, code: "ma_hoc_sinh_sai", ma: "co dau cach" },
      { dong: 6, code: "ten_qua_dai" },
      { dong: 6, code: "lop_sai" },
    ]);
  });
  it("lỗi cả tệp: trống, thiếu cột email, quá số dòng", () => {
    expect(docDanhSach("").loiTep).toBe("tep_trong");
    expect(docDanhSach("email\n").loiTep).toBe("tep_trong");
    expect(docDanhSach("ho_ten,lop\nAn,10A1\n").loiTep).toBe("thieu_cot_email");
    const dai = "email\n" + Array.from({ length: TOI_DA_DONG + 1 }, (_, i) => `u${i}@b.co`).join("\n");
    expect(docDanhSach(dai).loiTep).toBe("danh_sach_qua_dai");
  });
});

describe("A7: mã mời và tên miền", () => {
  it("mã mời: bỏ khoảng trắng, in hoa, đúng 10 ký tự", () => {
    expect(chuanHoaMaMoi(" abcd 12345e ")).toBe("ABCD12345E");
    expect(chuanHoaMaMoi("ABC")).toBeNull();
    expect(chuanHoaMaMoi("ABCDEFGHI!")).toBeNull();
  });
  it("tên miền: bỏ @, in thường, trống là tắt", () => {
    expect(chuanHoaTenMien(" @Truong.EDU.vn ")).toBe("truong.edu.vn");
    expect(chuanHoaTenMien("  ")).toBeNull();
  });
  it("hạn mã: 0 ngày là không hết hạn, tối đa 365 ngày", () => {
    const t = Date.UTC(2026, 11, 13);
    expect(hetHanSau(0, t)).toBeNull();
    expect(hetHanSau(400, t)).toBeNull();
    expect(hetHanSau(30, t)).toBe(new Date(t + 30 * 86_400_000).toISOString());
  });
  it("mã hết hiệu lực khi hết lượt hoặc quá hạn", () => {
    const t = Date.UTC(2026, 11, 13);
    expect(maHetHieuLuc({ used: 5, max_uses: 5, expires_at: null }, t)).toBe(true);
    expect(maHetHieuLuc({ used: 1, max_uses: 5, expires_at: new Date(t - 1).toISOString() }, t)).toBe(true);
    expect(maHetHieuLuc({ used: 1, max_uses: 5, expires_at: new Date(t + 1000).toISOString() }, t)).toBe(false);
  });
});

describe("A7: câu chữ", () => {
  const MA = ["email_sai", "ten_qua_dai", "lop_sai", "ma_hoc_sinh_sai", "trung_email_trong_tep", "trung_ma_trong_tep", "ma_da_dung", "dong_sai", "tep_trong", "thieu_cot_email", "danh_sach_qua_dai", "danh_sach_trong", "danh_sach_co_loi", "ma_moi_sai", "ma_moi_het_han", "ma_moi_het_luot", "so_luot_sai", "ten_mien_sai"];
  it("mọi mã lỗi có câu chữ ở cả hai ngôn ngữ", () => {
    for (const m of MA) {
      expect((vi.hocKy.loi as Record<string, string>)[m], m).toBeTruthy();
      expect((en.hocKy.loi as Record<string, string>)[m], m).toBeTruthy();
    }
  });
  it("thông báo thành công nằm trong danh sách cho phép", () => {
    for (const ok of ["tvDaDuyet", "tvDaTuChoi", "tvDaTaoMa", "tvDaXoaMa", "tvDaLuuTenMien"]) {
      expect(docFlash({ ok })).toMatchObject({ ok });
      expect((vi.hocKy.chiTiet as unknown as Record<string, string>)[ok]).toBeTruthy();
      expect((en.hocKy.chiTiet as unknown as Record<string, string>)[ok]).toBeTruthy();
    }
  });
  it("hai ngôn ngữ có cùng bộ khoá cho trang thành viên và trang tham gia", () => {
    const khoa = (o: object, p = ""): string[] => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? khoa(v, `${p}${k}.`) : [`${p}${k}`]));
    expect(khoa(vi.thanhVien).sort()).toEqual(khoa(en.thanhVien).sort());
    expect(khoa(vi.thamGia).sort()).toEqual(khoa(en.thamGia).sort());
  });
});
