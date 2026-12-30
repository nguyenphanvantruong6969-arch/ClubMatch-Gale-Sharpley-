import { cache } from "react";
import type { Kq, Rest } from "@/lib/db/rest";
import { NGAY_ISO, TRANG_THAI_DD, type TrangThaiDd } from "@/lib/phan_bo/diem_danh";
import type { Nghi } from "@/lib/lich/ics";
import { chuanXuongDong } from "@/lib/thong_bao_clb/du_lieu";

/**
 * QL3..QL6: nhật ký buổi, ban cán sự, hồ sơ tham gia, sự kiện CLB. Khớp các hàm SQL trong migration 20261224*.
 * Quyền được kiểm trong SQL; ở đây chỉ đọc form và gọi hàm. Không có gì đi vào phân bổ.
 */
export const BUOI_MAX = { noiDung: 2000, diaDiem: 120, soPhut: 600, ngayToi: 120 } as const;
export const SU_KIEN_MAX = { ten: 120, moTa: 2000, diaDiem: 120, soPhut: 1440, soCho: 2000, lyDo: 500, tongKet: 2000 } as const;
export const VAI_TRO_BAN = ["truong", "pho"] as const;
export type VaiTroBan = (typeof VAI_TRO_BAN)[number];

export type NhatKy = {
  hom_nay: string;
  buoi: { ngay: string; noi_dung: string; dia_diem: string; so_phut: number | null }[];
  /** BN1: thiếu cả ba khi cơ sở dữ liệu chưa chạy migration (khối báo nghỉ ẩn). */
  nghi?: Nghi[];
  so_nhan?: number;
  lich?: { tu: string; den: string; thu: number; ket_thuc: string | null } | null;
};
export type BanCanSu = {
  ban: { membership_id: string; ten: string; lop: string; vai_tro: VaiTroBan; con_trong_clb: boolean }[];
  buoi_ho: string[];
};
export type NhapThongBao = { id: string; tieu_de: string; noi_dung: string; tac_gia?: string; created_at: string };
export type ViecBan = { club_id: string; club_name: string; term_name: string; vai_tro: VaiTroBan };
export type TrangBan = {
  clb: { id: string; name: string };
  term_name: string;
  hom_nay: string;
  ngay: string;
  gv_da_ghi: boolean;
  hoc_sinh: { membership_id: string; ten: string; lop: string; trang_thai: TrangThaiDd | null }[];
  nhap: NhapThongBao[];
};
export type SoThamGia = { so_buoi_co_mat: number; so_buoi_tong: number; so_phut: number; vai_tro: VaiTroBan | "thanh_vien" };
export type ThamGiaClb = {
  term: { id: string; name: string; phase: string };
  clb: { id: string; name: string };
  hoc_sinh: (SoThamGia & { membership_id: string; ten: string; lop: string; so_buoi_co_gio: number; record_id: string | null; da_xac_nhan: boolean; co_thay_doi: boolean })[];
};
export type BanGhiThamGia = SoThamGia & {
  id: string; club_name: string; term_name: string; so_buoi_co_gio: number; tu: string; den: string; nguoi_xac_nhan: string; xac_nhan_luc: string; ho_ten: string;
};
export type ThamGiaCuaToi = { ho_ten: string; xac_nhan: BanGhiThamGia[]; chua_xac_nhan: (SoThamGia & { club_name: string; term_name: string })[] };

export type TrangThaiSk = "de_xuat" | "da_duyet" | "tu_choi" | "tong_ket" | "huy";
export type SuKien = {
  id: string; club_id: string; club_name: string; ten: string; mo_ta: string; dia_diem: string; ngay: string; so_phut: number | null;
  so_cho: number | null; chi_thanh_vien: boolean; trang_thai: TrangThaiSk; ly_do: string; tong_ket: string; so_dang_ky: number; so_co_mat: number;
};
export type QuanLySuKien = {
  term: { id: string; name: string; phase: string }; la_admin: boolean; hom_nay: string; clb: { id: string; name: string }[]; su_kien: SuKien[];
};
export type ChiTietSuKien = {
  su_kien: SuKien; term_id: string; la_admin: boolean; hom_nay: string;
  dang_ky: { membership_id: string; ten: string; lop: string; co_mat: boolean }[];
};
export type SuKienCuaToi = {
  sap_toi: (Omit<SuKien, "so_co_mat" | "ly_do" | "tong_ket"> & { da_dang_ky: boolean })[];
  da_tham_gia: { id: string; ten: string; club_name: string; ngay: string; so_phut: number | null }[];
};

export const docNhatKy = (rest: Rest, club: string): Promise<Kq<NhatKy>> => rest.rpc("nhat_ky_buoi", { p_club: club });
export const docBanCanSu = (rest: Rest, club: string): Promise<Kq<BanCanSu>> => rest.rpc("ban_can_su", { p_club: club });
export const docNhapThongBao = (rest: Rest, club: string): Promise<Kq<NhapThongBao[]>> => rest.rpc("nhap_thong_bao", { p_club: club });
/** LG12: một lần mỗi lượt dựng trang (React `cache`): trang hỏi trước, khối đường dẫn ở cuối trang dùng lại. */
export const docViecBan = cache((rest: Rest, org: string): Promise<Kq<ViecBan[]>> => rest.rpc("viec_ban_can_su", { p_org: org }));
export const docTrangBan = (rest: Rest, club: string, ngay: string | null): Promise<Kq<TrangBan>> =>
  rest.rpc("ban_can_su_clb", { p_club: club, p_ngay: ngay });
export const docThamGiaClb = (rest: Rest, club: string): Promise<Kq<ThamGiaClb>> => rest.rpc("ho_so_tham_gia_clb", { p_club: club });
export const docThamGiaCuaToi = (rest: Rest, org: string): Promise<Kq<ThamGiaCuaToi>> => rest.rpc("ho_so_tham_gia_cua_toi", { p_org: org });
export const docQuanLySuKien = (rest: Rest, term: string): Promise<Kq<QuanLySuKien>> => rest.rpc("su_kien_quan_ly", { p_term: term });
export const docChiTietSuKien = (rest: Rest, id: string): Promise<Kq<ChiTietSuKien>> => rest.rpc("su_kien_chi_tiet", { p_id: id });
export const docSuKienCuaToi = (rest: Rest, org: string): Promise<Kq<SuKienCuaToi>> => rest.rpc("su_kien_cua_toi", { p_org: org });

const chu = (f: FormData, k: string) => (typeof f.get(k) === "string" ? chuanXuongDong(f.get(k) as string).trim() : "");

/** Số nguyên trong [1, max]; ô trống là null; sai thì undefined. */
export function docSo(v: string, max: number): number | null | undefined {
  if (v === "") return null;
  if (!/^\d{1,5}$/.test(v)) return undefined;
  const n = Number(v);
  return n >= 1 && n <= max ? n : undefined;
}

export function docBuoi(f: FormData): { p_ngay: string; p_noi_dung: string; p_dia_diem: string; p_so_phut: number | null } | null {
  const ngay = chu(f, "ngay");
  const noiDung = chu(f, "noi_dung");
  const diaDiem = chu(f, "dia_diem");
  const soPhut = docSo(chu(f, "so_phut"), BUOI_MAX.soPhut);
  if (!NGAY_ISO.test(ngay) || noiDung.length > BUOI_MAX.noiDung || diaDiem.length > BUOI_MAX.diaDiem || soPhut === undefined) return null;
  return { p_ngay: ngay, p_noi_dung: noiDung, p_dia_diem: diaDiem, p_so_phut: soPhut };
}

export function docSuKien(f: FormData) {
  const ten = chu(f, "ten");
  const moTa = chu(f, "mo_ta");
  const diaDiem = chu(f, "dia_diem");
  const ngay = chu(f, "ngay");
  const soPhut = docSo(chu(f, "so_phut"), SU_KIEN_MAX.soPhut);
  const soCho = docSo(chu(f, "so_cho"), SU_KIEN_MAX.soCho);
  if (!ten || ten.length > SU_KIEN_MAX.ten || moTa.length > SU_KIEN_MAX.moTa || diaDiem.length > SU_KIEN_MAX.diaDiem
    || !NGAY_ISO.test(ngay) || soPhut === undefined || soCho === undefined) return null;
  return { p_ten: ten, p_mo_ta: moTa, p_dia_diem: diaDiem, p_ngay: ngay, p_so_phut: soPhut, p_so_cho: soCho, p_chi_thanh_vien: f.get("chi_thanh_vien") === "1" };
}

/** Điểm danh hộ: chỉ nhận trạng thái hợp lệ (ô `tt_<membership_id>`), như `docForm` của D6. */
export const laTrangThai = (v: unknown): v is TrangThaiDd => (TRANG_THAI_DD as readonly unknown[]).includes(v);

/** Số giờ từ số phút, một chữ số lẻ, theo ngôn ngữ. */
export function soGio(phut: number, locale: string): string {
  return new Intl.NumberFormat(locale === "en" ? "en-GB" : "vi-VN", { maximumFractionDigits: 1 }).format(phut / 60);
}

/** BN1: «Thứ Sáu 25/12», cùng cách viết với tin gửi học sinh. */
export function ngayThu(ngay: string, locale: string): string {
  const d = new Date(`${ngay.slice(0, 10)}T00:00:00Z`);
  const l = locale === "en" ? "en-GB" : "vi-VN";
  return `${new Intl.DateTimeFormat(l, { weekday: "long", timeZone: "UTC" }).format(d)} ${new Intl.DateTimeFormat(l, { day: "numeric", month: "numeric", timeZone: "UTC" }).format(d)}`;
}

export function ngayHien(ngay: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(new Date(`${ngay.slice(0, 10)}T00:00:00Z`));
}
