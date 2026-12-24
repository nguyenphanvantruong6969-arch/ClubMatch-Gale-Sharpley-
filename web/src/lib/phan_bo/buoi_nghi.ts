/**
 * BN1: soạn tin gửi câu lạc bộ khi báo nghỉ, sinh hoạt lại hoặc đổi phòng. Hàm thuần dùng chung cho server (tin thật)
 * và trình duyệt (xem trước), nên chữ hiện ra trước khi bấm đúng là chữ được gửi. Mẫu lấy từ `messages/vi.json`.
 */
import { TIEU_DE_MAX } from "@/lib/thong_bao_clb/du_lieu";

export const LY_DO_MAX = 200;
export const KHOA_TIN = ["nghiTieuDe", "nghiNoiDung", "lyDo", "moTieuDe", "moNoiDung", "phongTieuDe", "phongNoiDung", "phongTrong"] as const;
export type MauTin = Record<(typeof KHOA_TIN)[number], string>;
export type LoaiTin = "nghi" | "mo" | "phong";

const dien = (mau: string, v: Record<string, string>) => mau.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");

/** `giaTri` là lý do (nghỉ) hoặc phòng mới (đổi phòng); sinh hoạt lại không dùng. */
export function soanTin(mau: MauTin, loai: LoaiTin, v: { clb: string; ngay: string; giaTri: string }): { tieuDe: string; noiDung: string } {
  const d = new Date(`${v.ngay}T00:00:00Z`);
  const chu = {
    clb: v.clb,
    thu: new Intl.DateTimeFormat("vi-VN", { weekday: "long", timeZone: "UTC" }).format(d),
    ngay: new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "numeric", timeZone: "UTC" }).format(d),
    phong: v.giaTri.trim(),
    ly_do: v.giaTri.trim(),
  };
  // SQL đếm ký tự (không phải đơn vị UTF-16) nên cắt theo ký tự.
  const tieuDe = [...dien(mau[`${loai}TieuDe`], chu)].slice(0, TIEU_DE_MAX).join("");
  const noiDung = dien(mau[`${loai}NoiDung`], chu) + (loai === "nghi" && chu.ly_do ? ` ${dien(mau.lyDo, chu)}` : "");
  return { tieuDe, noiDung };
}
