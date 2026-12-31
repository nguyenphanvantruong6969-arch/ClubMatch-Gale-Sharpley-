/**
 * Trang chủ quản trị (F2/A2): chọn học kỳ đang chạy và dựng danh sách "việc tiếp theo". Hàm THUẦN, không ghi gì.
 * Điều kiện chuyển giai đoạn KHÔNG tính lại ở đây: trang gọi đúng hàm SQL `kiem_tra_chuyen` (như trang học kỳ) và chỉ đưa vào số lỗi.
 */
import { soSanhLop } from "@/lib/ten_lop";
import { buocTiep } from "../hoc_ky/du_lieu";
import { GIAI_DOAN, type GiaiDoan } from "../hoc_ky/giai_doan";
import { tiLe } from "@/lib/ti_le";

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

/* ------------------------------------------------------------------ UX1: thuật sĩ 5 bước của trang chủ quản trị */

export const BUOC = ["nhapDanhSach", "chuanBi", "phatMa", "moDongCong", "xepCongBo"] as const;
export type MaBuoc = (typeof BUOC)[number];
export type TrangThaiBuoc = "xong" | "dang" | "chua";
export interface BuocThuatSi { ma: MaBuoc; trangThai: TrangThaiBuoc }

export interface DauVaoThuatSi {
  /** Trường đã có danh sách học sinh (roster) chưa; null = không đọc được (coi như chưa). */
  coDanhSach: boolean | null;
  /** Đã phát mã cho học sinh (mã mời vai học sinh, hoặc đã có em vào trường theo danh sách) chưa. */
  coMa: boolean | null;
  /** Giai đoạn của học kỳ hiện tại; null = chưa có học kỳ. */
  phase: GiaiDoan | null;
}

const tu = (g: GiaiDoan | null, moc: GiaiDoan) => g !== null && GIAI_DOAN.indexOf(g) >= GIAI_DOAN.indexOf(moc);

/**
 * Năm bước: Nhập danh sách → Chuẩn bị học kỳ (buổi, câu lạc bộ, giáo viên; xong từ PRECHECK) → Phát mã → Mở/đóng cổng (xong khi học kỳ đã qua
 * OPEN, tức CLOSED trở đi) → Xếp và công bố (xong khi PUBLISHED trở đi). Bước "đang" là bước đầu tiên chưa xong; các bước sau nó là "chưa"
 * dù có thể đã làm trước (vd. mở cổng trước khi nhập danh sách vẫn được tính xong).
 */
export function buocThuatSi(d: DauVaoThuatSi): BuocThuatSi[] {
  const xong: Record<MaBuoc, boolean> = {
    nhapDanhSach: d.coDanhSach === true,
    chuanBi: tu(d.phase, "PRECHECK"),
    phatMa: d.coMa === true,
    moDongCong: tu(d.phase, "CLOSED"),
    xepCongBo: tu(d.phase, "PUBLISHED"),
  };
  const dau = BUOC.find((b) => !xong[b]);
  return BUOC.map((ma) => ({ ma, trangThai: xong[ma] ? "xong" : ma === dau ? "dang" : "chua" }));
}

/** Phần trăm bước đã xong (0–100, số nguyên). */
export const phanTramBuoc = (ds: readonly BuocThuatSi[]) =>
  ds.length ? Math.round((ds.filter((b) => b.trangThai === "xong").length / ds.length) * 100) : 0;

export interface PhanTramLop { lop: string; nop: number; tong: number; pt: number }

/** Bảng % đã nộp theo lớp khi cổng đang mở: lớp chậm nhất lên đầu (cùng % thì theo tên lớp). Lớp không có em nào bị bỏ. */
export function phanTramTheoLop(lop: readonly { lop: string; da_nop: number; tong: number }[]): PhanTramLop[] {
  return lop
    .filter((l) => l.tong > 0)
    .map((l) => ({ lop: l.lop, nop: l.da_nop, tong: l.tong, pt: tiLe(l.da_nop, l.tong).pt }))
    .sort((a, b) => a.pt - b.pt || soSanhLop(a.lop, b.lop));
}
