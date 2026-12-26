import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PhaseBar from "../src/components/hoc_ky/PhaseBar";
import PhieuThietLapForm, { type NhanPhieu } from "../src/components/hoc_ky/PhieuThietLapForm";
import ThongBao from "../src/components/hoc_ky/ThongBao";
import vi from "../messages/vi.json";
import { GIAI_DOAN, type GiaiDoan } from "../src/lib/hoc_ky/giai_doan";

const nhanGd = vi.hocKy.giaiDoan as Record<GiaiDoan, string>;

describe("PhaseBar", () => {
  it("đủ mười giai đoạn, đúng một giai đoạn hiện tại có aria-current và chữ, không chỉ màu", () => {
    const h = renderToStaticMarkup(createElement(PhaseBar, { hienTai: "OPEN", nhan: nhanGd, nhanHienTai: "Hiện tại", nhanDaQua: "Đã qua" }));
    expect((h.match(/<li /g) ?? []).length).toBe(GIAI_DOAN.length);
    expect((h.match(/aria-current="step"/g) ?? []).length).toBe(1);
    expect(h).toContain("Hiện tại");
    expect((h.match(/Đã qua/g) ?? []).length).toBe(2); // SETUP, PRECHECK
    expect(h).toContain(nhanGd.DEMAND_REVIEW);
  });
});

describe("ThongBao", () => {
  it("lỗi dùng role=alert, thành công có dấu ✓ và chữ; danh sách điều cần làm có đủ mục", () => {
    expect(renderToStaticMarkup(createElement(ThongBao, { loai: "err", tieuDe: "Sai" }))).toContain('role="alert"');
    expect(renderToStaticMarkup(createElement(ThongBao, { loai: "ok", tieuDe: "Xong" }))).toContain("✓ Xong");
    const h = renderToStaticMarkup(createElement(ThongBao, { loai: "info", tieuDe: "Còn 2", muc: ["a", "b"] }));
    expect((h.match(/<li>/g) ?? []).length).toBe(2);
  });
  it("chữ người dùng bị thoát (không chèn được HTML)", () => {
    const h = renderToStaticMarkup(createElement(ThongBao, { loai: "err", tieuDe: "<img src=x onerror=alert(1)>" }));
    expect(h).not.toContain("<img");
  });
});

const nhanPhieu: NhanPhieu = {
  lich: "Lịch", lichViDu: "Ví dụ: 15:30", moNhom: "Mở nhóm?", co: "Có", khong: "Không", choToiDa: "Chỗ", lyDo: "Lý do", lyDoHint: "ví dụ", phong: "Phòng", thanhVien: "Thành viên", kyNang: "Kỹ năng?",
  thuThach: "Thử thách", thuThachTen: { TRAC_NGHIEM: "Trắc nghiệm", VIDEO: "Video", ANH: "Ảnh" }, diemSan: "Mốc", diemSanHint: "0 đến 10",
  loaiTuDong: "Loại (tự động)", luu: "Lưu", canDuyet: "Cần duyệt", loaiTen: vi.hocKy.loai, lyDoLoai: vi.hocKy.lyDoLoai, loi: vi.hocKy.loi,
};
const noop = () => {};

describe("PhieuThietLapForm", () => {
  it("lần đầu (chưa điền) mặc định là LIMITED kèm lý do, chưa hiện lỗi, có nút Lưu và trường ẩn", () => {
    const h = renderToStaticMarkup(createElement(PhieuThietLapForm, { action: noop, clubId: "c1", locale: "vi", org: "truong-a", khoi: false, nhan: nhanPhieu, bd: {} }));
    expect(h).toContain("Loại (tự động): Giới hạn");
    expect(h).toContain(vi.hocKy.lyDoLoai.co_gioi_han_khong_ky_nang);
    expect(h).not.toContain(vi.hocKy.loi.thieu_so_cho);
    expect(h).toContain('name="clubId"');
    expect(h).toContain('name="locale"');
    expect(h).toContain(">Lưu<");
  });
  it("Tuyển chọn đã lưu: hiện loại Tuyển chọn, lý do cần kỹ năng, cần duyệt, ô mốc điểm", () => {
    const h = renderToStaticMarkup(createElement(PhieuThietLapForm, {
      action: noop, clubId: "c1", locale: "vi", org: "truong-a", khoi: false, nhan: nhanPhieu,
      bd: { moNhom: false, sucChuaToiDa: 10, lyDoGioiHan: "phòng", soThanhVienToiThieu: 5, canKyNang: true, loaiThuThach: "VIDEO", diemSan: 6 },
    }));
    expect(h).toContain("Loại (tự động): Tuyển chọn");
    expect(h).toContain("Cần duyệt");
    expect(h).toContain('name="diemSan"');
  });
  it("FREE: không hỏi số chỗ, hỏi sức chứa phòng", () => {
    const h = renderToStaticMarkup(createElement(PhieuThietLapForm, { action: noop, clubId: "c1", locale: "vi", org: "x", khoi: false, nhan: nhanPhieu, bd: { moNhom: true, sucChuaPhong: 30, soThanhVienToiThieu: 5 } }));
    expect(h).toContain("Loại (tự động): Tự do");
    expect(h).toContain('name="phong"');
    expect(h).not.toContain('name="cho"');
  });
  it("loại đã khóa (từ OPEN): mọi ô bị vô hiệu và không có nút Lưu", () => {
    const h = renderToStaticMarkup(createElement(PhieuThietLapForm, { action: noop, clubId: "c1", locale: "vi", org: "x", khoi: true, nhan: nhanPhieu, bd: { sucChuaToiDa: 5, lyDoGioiHan: "a", soThanhVienToiThieu: 3 } }));
    expect(h).not.toContain(">Lưu<");
    expect((h.match(/disabled=""/g) ?? []).length).toBeGreaterThanOrEqual(5);
  });
});
