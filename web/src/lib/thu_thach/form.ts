/**
 * Đổi dữ liệu biểu mẫu (FormData / chuỗi) của màn hình soạn thử thách thành dữ liệu có kiểu, và ngược lại cho ô nhập ngày giờ.
 * Thuần và kiểm được bằng test; máy chủ vẫn kiểm lại bằng `kiemTraCau` rồi SQL (RLS + trigger) mới là hàng rào cuối.
 */
import type { Loi } from "../supabase/rest";
import { CO_CAU_MAC_DINH, DO_KHO, kiemTraCoCau, NHOM, TOI_DA_DAP_AN, type CauHoi, type CoCau, type DoKho, type LoaiCau, type LoaiThuThach } from "./ngan_hang";

type Nguon = { get(k: string): FormDataEntryValue | null };
const chuoi = (f: Nguon, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");
/** Số hoặc `NaN` khi ô trống hay sai: để `kiemTra*` báo lỗi, không đoán. */
const so = (f: Nguon, k: string) => {
  const v = chuoi(f, k);
  return v === "" ? Number.NaN : Number(v);
};

/** Trường nhập ngày giờ theo giờ Việt Nam (UTC+7): trường học ở Việt Nam, và trình duyệt cho `datetime-local` không có múi giờ. */
export const MUI_GIO = "+07:00";
const NGAY_GIO = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

/** `2026-12-10T08:30` (giờ Việt Nam) -> ISO có múi giờ; chuỗi sai dạng hoặc ngày không có thật -> null. */
export function ngayGioTuO(s: string): string | null {
  const m = NGAY_GIO.exec(s.trim());
  if (!m) return null;
  const iso = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00${MUI_GIO}`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  // Ngày không có thật (30/02) bị JavaScript cuốn sang tháng sau: so lại.
  const lai = new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 16);
  return lai === s.trim() ? iso : null;
}

/** ISO (UTC hoặc có múi giờ) -> giá trị cho `datetime-local` theo giờ Việt Nam. */
export function oTuNgayGio(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 16);
}

export interface CaiDatThuThach {
  kind: LoaiThuThach;
  title: string;
  duration_sec: number;
  per_question_sec: number;
  pass_mark: number;
  opens_at: string;
  closes_at: string;
  mix: CoCau;
  first_session_check: boolean;
  fast_threshold_ms: number | null;
}

const nguyenTrong = (x: number, a: number, b: number) => Number.isInteger(x) && x >= a && x <= b;

/** Cài đặt thử thách từ biểu mẫu. Thời lượng nhập theo PHÚT, giới hạn mỗi câu theo GIÂY, ngưỡng nhanh theo giây (rỗng = tự tính). */
export function docCaiDat(f: Nguon, cuHienTai?: LoaiThuThach): { ok: boolean; data: CaiDatThuThach | null; loi: Loi[] } {
  const e: Loi[] = [];
  const kind = (cuHienTai ?? chuoi(f, "kind")) as LoaiThuThach;
  if (kind !== "QUIZ" && kind !== "MEDIA") e.push({ code: "loai_thu_thach_sai", params: {} });
  const title = chuoi(f, "title").slice(0, 200);
  const phut = so(f, "phut");
  if (!(phut >= 0.5 && phut <= 120)) e.push({ code: "thoi_luong_sai", params: {} });
  const perQ = so(f, "moiCau");
  if (!nguyenTrong(perQ, 5, 3600)) e.push({ code: "gioi_han_cau_sai", params: {} });
  const pass = so(f, "diemDat");
  if (!nguyenTrong(pass, 0, 10)) e.push({ code: "diem_dat_sai", params: {} });
  const mo = ngayGioTuO(chuoi(f, "mo"));
  const dong = ngayGioTuO(chuoi(f, "dong"));
  if (!mo || !dong || new Date(dong) <= new Date(mo)) e.push({ code: "cua_so_sai", params: {} });
  const mix: CoCau = { easy: so(f, "mixDe"), medium: so(f, "mixVua"), hard: so(f, "mixKho") };
  for (const d of DO_KHO) if (Number.isNaN(mix[d])) mix[d] = 0;
  if (kind === "QUIZ" && kiemTraCoCau(mix).length) e.push({ code: "co_cau_sai", params: {} });
  const ngay = chuoi(f, "nguongNhanh");
  const nguong = ngay === "" ? null : Math.round(Number(ngay) * 1000);
  if (nguong !== null && !(Number.isFinite(nguong) && nguong >= 0 && nguong <= 600_000)) e.push({ code: "nguong_nhanh_sai", params: {} });
  if (e.length) return { ok: false, data: null, loi: e };
  return {
    ok: true, loi: [],
    data: {
      kind, title, duration_sec: Math.round(phut * 60), per_question_sec: perQ, pass_mark: pass, opens_at: mo!, closes_at: dong!,
      mix: kind === "QUIZ" ? mix : CO_CAU_MAC_DINH, first_session_check: chuoi(f, "buoiDau") === "co", fast_threshold_ms: nguong,
    },
  };
}

/** Một câu hỏi từ biểu mẫu. Lựa chọn trống bị bỏ; chỉ số đáp án đúng tính theo vị trí SAU khi bỏ ô trống. */
export function docCauHoi(f: Nguon): CauHoi {
  const kind = chuoi(f, "kind") as LoaiCau;
  const id = chuoi(f, "id");
  const c: CauHoi = {
    ...(id ? { id } : {}), kind, stem: chuoi(f, "stem"), difficulty: chuoi(f, "doKho") as DoKho, bankGroup: chuoi(f, "nhom") || null,
    points: so(f, "diem"), sort: Number.isInteger(so(f, "sort")) ? so(f, "sort") : 0, key: null,
  };
  if (c.bankGroup !== null && !NHOM.test(c.bankGroup)) c.bankGroup = "\u0000";   // để kiemTraCau báo `cau_nhom_sai`, không lặng lẽ sửa
  if (kind === "mcq") {
    const tho = Array.from({ length: TOI_DA_DAP_AN }, (_, i) => chuoi(f, `dapAn${i}`));
    const dung = so(f, "dung");
    const giu: number[] = [];
    tho.forEach((s, i) => { if (s !== "") giu.push(i); });
    c.options = giu.map((i) => tho[i]);
    const viTri = giu.indexOf(dung);
    c.key = { choice: viTri };
  } else if (kind === "numeric") {
    const v = so(f, "giaTri");
    const sai = chuoi(f, "saiSo");
    c.key = { value: v, tolerance: sai === "" ? 0 : Number(sai) };
  }
  return c;
}
