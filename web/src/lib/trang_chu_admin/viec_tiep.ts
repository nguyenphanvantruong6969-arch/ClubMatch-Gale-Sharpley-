/**
 * Trang chủ quản trị (F2/A2): chọn học kỳ đang chạy và dựng danh sách "việc tiếp theo". Hàm THUẦN, không ghi gì.
 * Điều kiện chuyển giai đoạn KHÔNG tính lại ở đây: trang gọi đúng hàm SQL `kiem_tra_chuyen` (như trang học kỳ) và chỉ đưa vào số lỗi.
 */
import { buocTiep } from "../hoc_ky/du_lieu";
import { GIAI_DOAN, type GiaiDoan } from "../hoc_ky/giai_doan";

export interface HocKyNgan { id: string; name: string; phase: GiaiDoan }

/** Học kỳ "hiện tại": học kỳ mới nhất (danh sách đã xếp mới trước) chưa lưu trữ; không có thì null. */
export function chonHocKyHienTai<T extends HocKyNgan>(ds: readonly T[]): T | null {
  return ds.find((h) => h.phase !== "ARCHIVED") ?? null;
}

/** Tổng đếm tiến độ đăng ký (cộng các lớp), hoặc null nếu chưa đọc / chưa tới lúc mở cổng. */
export interface TongTienDo { nop: number; nhap: number; chua: number; tong: number }

export function congTienDo(lop: readonly { da_nop: number; nhap: number; chua_bat_dau: number; tong: number }[]): TongTienDo {
  return lop.reduce((a, l) => ({ nop: a.nop + l.da_nop, nhap: a.nhap + l.nhap, chua: a.chua + l.chua_bat_dau, tong: a.tong + l.tong }), { nop: 0, nhap: 0, chua: 0, tong: 0 });
}

/** Có nên đọc tiến độ đăng ký cho giai đoạn này không (từ OPEN trở đi, như trang Tiến độ). */
export const coTienDo = (g: GiaiDoan) => GIAI_DOAN.indexOf(g) >= GIAI_DOAN.indexOf("OPEN");

export type DichDen = "hocKy" | "tienDo";
export interface Viec {
  /** Khoá câu chữ trong `trangChuAdmin.viec.*`. */
  ma: "thieuDieuKien" | "chuyenDuoc" | "chuaKiemDuoc" | "conChuaNop" | "daNopHet" | "hetBuoc";
  /** Tham số cho câu chữ; `giaiDoan` là MÃ giai đoạn, trang tự dịch. */
  tham: Record<string, string | number>;
  den: DichDen;
}

export interface DauVaoViec {
  phase: GiaiDoan;
  /** Số điều kiện còn thiếu cho bước tiếp theo theo `kiem_tra_chuyen`; null = không kiểm được (lỗi đọc). Bỏ qua khi không có bước tiếp. */
  soThieu: number | null;
  tienDo: TongTienDo | null;
}

/** Danh sách việc tiếp theo cho học kỳ hiện tại, theo thứ tự nên làm. Không bao giờ rỗng. */
export function viecTiepTheo(d: DauVaoViec): Viec[] {
  const ra: Viec[] = [];
  const { tien } = buocTiep(d.phase);
  if (d.phase === "OPEN" && d.tienDo && d.tienDo.tong > 0) {
    const con = d.tienDo.tong - d.tienDo.nop;
    ra.push(con > 0
      ? { ma: "conChuaNop", tham: { n: con, tong: d.tienDo.tong }, den: "tienDo" }
      : { ma: "daNopHet", tham: { tong: d.tienDo.tong }, den: "tienDo" });
  }
  if (!tien) {
    ra.push({ ma: "hetBuoc", tham: {}, den: "hocKy" });
  } else if (d.soThieu === null) {
    ra.push({ ma: "chuaKiemDuoc", tham: { giaiDoan: tien }, den: "hocKy" });
  } else if (d.soThieu > 0) {
    ra.push({ ma: "thieuDieuKien", tham: { giaiDoan: tien, n: d.soThieu }, den: "hocKy" });
  } else {
    ra.push({ ma: "chuyenDuoc", tham: { giaiDoan: tien }, den: "hocKy" });
  }
  return ra;
}
