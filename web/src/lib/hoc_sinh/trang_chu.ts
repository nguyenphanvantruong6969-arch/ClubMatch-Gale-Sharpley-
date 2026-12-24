/**
 * TH1: trang chủ học sinh sau khi công bố kết quả. Logic thuần (không đọc mạng, không đọc đồng hồ) và một lời đọc
 * `buoi_toi_cua_toi` (migration 20261225120000_th1_buoi_toi.sql).
 */
import type { Kq, Rest } from "@/lib/db/rest";
import type { GiaiDoan } from "@/lib/hoc_ky/giai_doan";
import { MUI_GIO, ngayDauTien, type MucLich, type Nghi } from "@/lib/lich/ics";
import { choHienTai, type DoiCho } from "@/lib/phan_bo/danh_sach_cho";

export const GIAI_DOAN_CLB_CUA_BAN: readonly GiaiDoan[] = ["PUBLISHED", "APPEAL", "MONITORING"];

/** Trang chủ hiện "Câu lạc bộ của bạn" (kể cả học kỳ đã lưu trữ) thay cho phần đăng ký. */
export function laSauCongBo(phase: GiaiDoan): boolean {
  return GIAI_DOAN_CLB_CUA_BAN.includes(phase) || phase === "ARCHIVED";
}

export type BuoiToi = { club_id: string; ngay: string; dia_diem: string };

export function docBuoiToi(rest: Rest, termId: string): Promise<Kq<BuoiToi[]>> {
  return rest.rpc<BuoiToi[]>("buoi_toi_cua_toi", { p_term: termId });
}

/** Ngày và giờ theo giờ Việt Nam tại thời điểm `bay`. */
export function bayGioVN(bay: Date): { ngay: string; gio: string } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: MUI_GIO, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(bay)
      .map((x) => [x.type, x.value]),
  );
  return { ngay: `${p.year}-${p.month}-${p.day}`, gio: `${p.hour}:${p.minute}` };
}

export type NgayToi = { loai: "ngay"; ngay: string } | { loai: "het" } | { loai: "khong" };

export const sauNgay = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/**
 * Ngày sinh hoạt kế tiếp của một buổi hằng tuần trong [tu, den]. Hôm nay vẫn tính đến hết giờ kết thúc (không có giờ thì cả ngày).
 * Trước `tu` là ngày đầu tiên; không còn ngày nào tới `den` là "het"; lịch thiếu hoặc sai là "khong".
 */
export function ngayToi(l: { tu: string; den: string; thu: number; ket_thuc: string | null }, bay: Date): NgayToi {
  const nay = bayGioVN(bay);
  const tu = l.tu > nay.ngay ? l.tu : nay.ngay;
  let ngay = ngayDauTien(tu, l.thu);
  if (!ngay || !ngayDauTien(l.den, l.thu)) return { loai: "khong" };
  if (ngay === nay.ngay && l.ket_thuc !== null && nay.gio >= l.ket_thuc) ngay = sauNgay(ngay, 7);
  return ngay > l.den ? { loai: "het" } : { loai: "ngay", ngay };
}

/**
 * BN1: như `ngayToi` nhưng bỏ qua các ngày đã báo nghỉ. `nghi` trả về là những buổi bị bỏ qua (theo thứ tự ngày);
 * `toi` là "het" khi mọi ngày còn lại tới `den` đều nghỉ.
 */
export function ngayToiBoNghi(l: { tu: string; den: string; thu: number; ket_thuc: string | null }, ds: Nghi[], bay: Date): { toi: NgayToi; nghi: Nghi[] } {
  let toi = ngayToi(l, bay);
  const nghi: Nghi[] = [];
  while (toi.loai === "ngay") {
    const ngay: string = toi.ngay;
    const x = ds.find((n) => n.ngay === ngay);
    if (!x) break;
    nghi.push(x);
    const sau = sauNgay(ngay, 7);
    toi = sau > l.den ? { loai: "het" } : { loai: "ngay", ngay: sau };
  }
  return { toi, nghi };
}

export type LichChoTrang = { tu: string; den: string; muc: MucLich[] };
export type DongBuoi = {
  day_id: string;
  nhan: string;
  club: { id: string; ten: string | null } | null;
  thu: number | null;
  bat_dau: string | null;
  ket_thuc: string | null;
  toi: NgayToi;
  phong: string | null;
  /** BN1: các buổi sắp tới đã báo nghỉ, đứng trước `toi`. */
  nghi: Nghi[];
};

export type DauVaoDong = {
  ngay: { id: string; label: string }[];
  dong: { day_id: string; club_id: string | null }[];
  clb: Record<string, { name: string }>;
  /** null = chưa đọc được thay đổi chỗ sau công bố. */
  doi: DoiCho[] | null;
  lich: LichChoTrang | null;
  phong: BuoiToi[];
  bay: Date;
};

/**
 * Một dòng cho mỗi buổi: câu lạc bộ em đang giữ chỗ BÂY GIỜ. Ưu tiên thay đổi chỗ (C6); không đọc được thì dùng lịch
 * (đã tính chỗ hiện tại); cuối cùng mới là kết quả lúc công bố.
 */
export function gomBuoi(d: DauVaoDong): DongBuoi[] {
  const lich = new Map((d.lich?.muc ?? []).filter((m) => m.vai === "hoc_sinh").map((m) => [m.day_id, m]));
  const cho = choHienTai(d.dong, d.doi ?? []);
  if (!d.doi) for (const [day, m] of lich) cho.set(day, m.club_id);
  for (const day of lich.keys()) if (!cho.has(day)) cho.set(day, lich.get(day)!.club_id);
  const nhanNgay = new Map(d.ngay.map((n) => [n.id, n.label]));
  const thuTu = [...cho.keys()].sort((a, b) => {
    const x = lich.get(a)?.thu ?? 8;
    const y = lich.get(b)?.thu ?? 8;
    return x - y || (nhanNgay.get(a) ?? "").localeCompare(nhanNgay.get(b) ?? "", "vi");
  });
  return thuTu.map((day) => {
    const id = cho.get(day) ?? null;
    const m = lich.get(day);
    const gio = m && m.club_id === id ? m : null;
    const { toi, nghi } = gio && d.lich
      ? ngayToiBoNghi({ tu: d.lich.tu, den: d.lich.den, thu: gio.thu, ket_thuc: gio.ket_thuc }, gio.nghi ?? [], d.bay)
      : { toi: { loai: "khong" } as NgayToi, nghi: [] };
    const phong = toi.loai === "ngay" ? d.phong.find((p) => p.club_id === id && p.ngay === toi.ngay)?.dia_diem ?? null : null;
    return {
      day_id: day,
      nhan: nhanNgay.get(day) ?? m?.label ?? "",
      club: id ? { id, ten: d.clb[id]?.name ?? (gio?.club_name ?? null) } : null,
      thu: gio?.thu ?? null,
      bat_dau: gio?.bat_dau ?? null,
      ket_thuc: gio?.ket_thuc ?? null,
      toi,
      phong,
      nghi,
    };
  });
}

/** Xếp theo thứ trong tuần: thứ của lịch, không có thì `session_day.weekday`; cả hai trống thì theo tên buổi. */
export function xepBuoi(dong: DongBuoi[], thuTrongTuan: Map<string, number | null>): DongBuoi[] {
  const khoa = (x: DongBuoi) => x.thu ?? thuTrongTuan.get(x.day_id) ?? 8;
  return [...dong].sort((a, b) => khoa(a) - khoa(b) || a.nhan.localeCompare(b.nhan, "vi"));
}
