import type { Rest } from "@/lib/db/rest";
import type { GiaiDoan } from "@/lib/hoc_ky/giai_doan";

/** B1: tiến độ nộp đăng ký theo lớp chủ nhiệm (hàm SQL `tien_do_lop`; không lộ nguyện vọng). */
export type TrangThaiNop = "chua" | "nhap" | "da_nop";
export interface HocSinhLop { lop: string; ten: string; ma: string; trang_thai: TrangThaiNop; luc: string | null }
export interface TongLop { lop: string; tong: number; da_nop: number; nhap: number }
export interface TienDo {
  term: { id: string; name: string; phase: GiaiDoan; closes_at: string | null };
  lop_duoc_gan: string[] | null;
  lop: TongLop[];
  hoc_sinh: HocSinhLop[];
}
export interface ChuNhiem { user_id: string; ten: string; email: string; lop: string[] }

export const TOI_DA_LOP = 20;

export const tienDoLop = (rest: Rest, termId: string) => rest.rpc<TienDo>("tien_do_lop", { p_term: termId });
export const danhSachChuNhiem = (rest: Rest, orgId: string) => rest.rpc<ChuNhiem[]>("danh_sach_chu_nhiem", { p_org: orgId });
export const datLopChuNhiem = (rest: Rest, orgId: string, userId: string, lop: string[]) =>
  rest.rpc<{ lop: string[] }>("dat_lop_chu_nhiem", { p_org: orgId, p_user: userId, p_lop: lop });

/** "10A1, 10A2; 11B" -> ["10A1", "10A2", "11B"]: tách theo dấu phẩy, chấm phẩy hoặc xuống dòng, bỏ trùng, sắp xếp. */
export function tachLop(s: string): string[] {
  return [...new Set(s.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));
}

/** Học kỳ mở sẵn khi chưa chọn: kỳ đang mở đăng ký, rồi kỳ mới nhất đã qua cổng; kỳ còn soạn (SETUP, PRECHECK) chỉ khi không còn gì khác. */
export function chonHocKy<T extends { id: string; phase: GiaiDoan }>(dsMoiTruoc: T[], chon?: string): T | undefined {
  if (chon) {
    const c = dsMoiTruoc.find((h) => h.id === chon);
    if (c) return c;
  }
  return dsMoiTruoc.find((h) => h.phase === "OPEN")
    ?? dsMoiTruoc.find((h) => h.phase !== "SETUP" && h.phase !== "PRECHECK" && h.phase !== "ARCHIVED")
    ?? dsMoiTruoc[0];
}

/** Học sinh còn phải nhắc (chưa nộp), giữ thứ tự lớp rồi tên. */
export const conPhaiNhac = (hs: HocSinhLop[]) => hs.filter((h) => h.trang_thai !== "da_nop");

/** Phần trăm làm tròn xuống (để 99,6% không hiện thành 100% khi còn em chưa nộp). */
export const phanTram = (a: number, tong: number) => (tong > 0 ? Math.floor((a * 100) / tong) : 0);
