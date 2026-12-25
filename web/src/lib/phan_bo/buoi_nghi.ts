/**
 * BN1: soạn tin gửi câu lạc bộ khi báo nghỉ, sinh hoạt lại hoặc đổi phòng. Hàm thuần dùng chung cho server (tin thật)
 * và trình duyệt (xem trước), nên chữ hiện ra trước khi bấm đúng là chữ được gửi. Mẫu lấy từ `messages/vi.json`.
 */
import { ngayDauTien } from "@/lib/lich/ics";
import { TIEU_DE_MAX } from "@/lib/thong_bao_clb/du_lieu";

export const LY_DO_MAX = 200;
export const KHOA_TIN = ["tienTo", "nghiTieuDe", "nghiNoiDung", "lyDo", "moTieuDe", "moNoiDung", "phongTieuDe", "phongNoiDung"] as const;
export type MauTin = Record<(typeof KHOA_TIN)[number], string>;
export type LoaiTin = "nghi" | "mo" | "phong";

const dien = (mau: string, v: Record<string, string>) => mau.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");

/** Ô đổi phòng chỉ hiện tin khi đã gõ một phòng khác phòng đang ghi; nghỉ và sinh hoạt lại luôn hiện. */
export function hienTin(loai: LoaiTin, giaTri: string, dangGhi = ""): boolean {
  return loai !== "phong" || (giaTri.trim() !== "" && giaTri.trim() !== dangGhi);
}

/** Cắt ở ranh giới từ và thêm «…». SQL đếm ký tự (không phải đơn vị UTF-16) nên đếm theo ký tự. */
function catTu(s: string, toiDa: number): string {
  const ky = [...s];
  if (ky.length <= toiDa) return s;
  const dau = ky.slice(0, toiDa - 1).join("");
  const cach = dau.lastIndexOf(" ");
  return `${(ky[toiDa - 1] === " " || cach <= 0 ? dau : dau.slice(0, cach)).replace(/[\s,.:;]+$/, "")}…`;
}

/**
 * Câu lạc bộ này có buổi vào `ngay` không: đúng thứ và nằm trong lịch học kỳ, hoặc đã có kế hoạch ghi cho ngày đó.
 * Không có lịch thì không biết được, nên coi là có.
 */
export function coBuoi(d: { lich?: { tu: string; den: string; thu: number } | null; buoi: { ngay: string }[] }, ngay: string): boolean {
  const l = d.lich;
  return !l || (ngay >= l.tu && ngay <= l.den && ngayDauTien(ngay, l.thu) === ngay) || d.buoi.some((b) => b.ngay === ngay);
}

/** `giaTri` là lý do (nghỉ) hoặc phòng mới (đổi phòng); sinh hoạt lại không dùng. */
export function soanTin(mau: MauTin, loai: LoaiTin, v: { clb: string; ngay: string; giaTri: string }): { tieuDe: string; noiDung: string } {
  const d = new Date(`${v.ngay}T00:00:00Z`);
  // Tên đã bắt đầu bằng «Câu lạc bộ» thì không thêm lần nữa.
  const coSan = v.clb.toLocaleLowerCase("vi").startsWith(mau.tienTo.toLocaleLowerCase("vi"));
  const chu = {
    clb: v.clb,
    ten: coSan ? v.clb : `${mau.tienTo} ${v.clb}`,
    thu: new Intl.DateTimeFormat("vi-VN", { weekday: "long", timeZone: "UTC" }).format(d),
    ngay: new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "numeric", timeZone: "UTC" }).format(d),
    phong: v.giaTri.trim(),
    ly_do: v.giaTri.trim(),
  };
  const tieuDe = catTu(dien(mau[`${loai}TieuDe`], chu), TIEU_DE_MAX);
  const noiDung = dien(mau[`${loai}NoiDung`], chu) + (loai === "nghi" && chu.ly_do ? ` ${dien(mau.lyDo, chu)}` : "");
  return { tieuDe, noiDung };
}
