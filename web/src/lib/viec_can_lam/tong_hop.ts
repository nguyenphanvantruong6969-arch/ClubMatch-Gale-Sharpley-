/**
 * Logic thuần của trang "Việc cần làm" (F1/A1): gom trạng thái phiếu đăng ký, các thử thách em phải làm và hạn đóng cổng
 * thành MỘT danh sách. Chỉ ĐỌC dữ liệu trang đăng ký và trang thử thách đã tải; không ghi gì, không gọi mạng, không đọc giờ hệ thống
 * (giờ hiện tại do nơi gọi truyền vào để kiểm thử được).
 */
import type { MucDanhSach } from "../lam_bai/du_lieu";

export type TrangThaiPhieu = "none" | "draft" | "submitted";
export type TrangThaiThuThach = "nop" | "dangLam" | "chuaLam" | "chuaMo" | "quaHan";
export type HanDong =
  | { loai: "khongHan" }
  | { loai: "dong" }
  | { loai: "phut" | "gio" | "ngay"; so: number };

export interface MucThuThach {
  id: string;
  clb: string;
  trangThai: TrangThaiThuThach;
  moLuc: string;
  dongLuc: string;
}

export interface ViecCanLam {
  phieu: TrangThaiPhieu;
  han: HanDong;
  thuThach: MucThuThach[];
  /** Số việc em còn phải làm ngay: phiếu chưa nộp + thử thách đang mở mà chưa nộp. */
  conLai: number;
  /** Số thử thách đã quá hạn mà chưa nộp (để nhắc nhẹ, không tính vào `conLai`). */
  quaHan: number;
}

/** Trạng thái một thử thách tại thời điểm `bayGio` (ms). Đã nộp luôn là "nop", dù hạn đã qua. */
export function trangThaiThuThach(m: MucDanhSach, bayGio: number): TrangThaiThuThach {
  if (m.luot?.submitted_at) return "nop";
  const mo = Date.parse(m.thuThach.opens_at);
  const dong = Date.parse(m.thuThach.closes_at);
  if (Number.isFinite(dong) && bayGio > dong) return "quaHan";
  if (Number.isFinite(mo) && bayGio < mo) return "chuaMo";
  return m.luot ? "dangLam" : "chuaLam";
}

/** Đếm ngược tới giờ đóng cổng, làm tròn LÊN: dưới 1 giờ tính phút, dưới 48 giờ tính giờ, còn lại tính ngày. */
export function tinhHan(hanDongIso: string | null, bayGio: number): HanDong {
  if (!hanDongIso) return { loai: "khongHan" };
  const d = Date.parse(hanDongIso);
  if (!Number.isFinite(d)) return { loai: "khongHan" };
  const con = d - bayGio;
  if (con <= 0) return { loai: "dong" };
  if (con < 3600_000) return { loai: "phut", so: Math.ceil(con / 60_000) };
  if (con < 48 * 3600_000) return { loai: "gio", so: Math.ceil(con / 3600_000) };
  return { loai: "ngay", so: Math.ceil(con / 86_400_000) };
}

/** "dd/MM HH:mm" theo giờ Việt Nam (UTC+7); chuỗi hỏng -> "". */
export function ngayGioVn(iso: string): string {
  const d = Date.parse(iso);
  if (!Number.isFinite(d)) return "";
  const s = new Date(d + 7 * 3600_000).toISOString();
  return `${s.slice(8, 10)}/${s.slice(5, 7)} ${s.slice(11, 16)}`;
}

export function gomViecCanLam(
  trangThai: TrangThaiPhieu,
  hanDongIso: string | null,
  ds: MucDanhSach[],
  bayGio: number,
): ViecCanLam {
  const thuThach = ds.map((m) => ({
    id: m.thuThach.id,
    clb: m.clb,
    trangThai: trangThaiThuThach(m, bayGio),
    moLuc: ngayGioVn(m.thuThach.opens_at),
    dongLuc: ngayGioVn(m.thuThach.closes_at),
  }));
  const viecMo = thuThach.filter((t) => t.trangThai === "chuaLam" || t.trangThai === "dangLam").length;
  return {
    phieu: trangThai,
    han: tinhHan(hanDongIso, bayGio),
    thuThach,
    conLai: (trangThai === "submitted" ? 0 : 1) + viecMo,
    quaHan: thuThach.filter((t) => t.trangThai === "quaHan").length,
  };
}
