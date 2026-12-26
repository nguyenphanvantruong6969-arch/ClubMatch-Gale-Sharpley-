import type { Kq, Rest } from "@/lib/db/rest";
import type { NgayNghi } from "@/lib/lich/ngay_nghi";

/**
 * D2: lịch sinh hoạt CLB dạng iCalendar (RFC 5545) để mở bằng Google Calendar, Apple Calendar, Outlook.
 * Mỗi buổi có CLB là một sự kiện lặp hằng tuần từ ngày đầu tiên đúng thứ (>= tu) tới hết ngày `den`. Giờ theo Asia/Ho_Chi_Minh
 * (không có giờ mùa hè, nên VTIMEZONE chỉ một khối). Không có giờ thì là sự kiện cả ngày. Hàm thuần, không đọc mạng.
 */
export const MUI_GIO = "Asia/Ho_Chi_Minh";
export const THU = [1, 2, 3, 4, 5, 6, 7] as const;
const BYDAY = ["", "MO", "TU", "WE", "TH", "FR", "SA", "SU"];

/** BN1: một buổi giáo viên đã báo nghỉ. */
export type Nghi = { ngay: string; ly_do: string; /** NC1: nhà trường cho nghỉ (ly_do là tên đợt nghỉ). */ chung?: boolean };
export type MucLich = {
  day_id: string; label: string; thu: number; bat_dau: string | null; ket_thuc: string | null;
  club_id: string; club_name: string; vai: "hoc_sinh" | "giao_vien";
  /** BN1: từ hôm nay trở đi; thiếu khi cơ sở dữ liệu chưa chạy migration. */
  nghi?: Nghi[];
};
export type LichCuaToi = {
  term: { id: string; name: string }; org: { name: string; slug: string }; tu: string; den: string; muc: MucLich[];
};
export type BuoiLich = { day_id: string; label: string; weekday: number | null; thu: number | null; bat_dau: string | null; ket_thuc: string | null };
export type LichHocKy = {
  tu: string | null; den: string | null; buoi: BuoiLich[];
  /** NC1: thiếu cả ba khi cơ sở dữ liệu chưa chạy migration (mục ngày nghỉ chung ẩn). */
  hom_nay?: string; giai_doan?: string; ngay_nghi?: NgayNghi[];
};

const NGAY = /^\d{4}-\d{2}-\d{2}$/;
const GIO = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Ngày đầu tiên từ `tu` (YYYY-MM-DD) rơi vào `thu` (1 = thứ Hai .. 7 = Chủ nhật); null nếu đầu vào sai. */
export function ngayDauTien(tu: string, thu: number): string | null {
  if (!NGAY.test(tu) || !Number.isInteger(thu) || thu < 1 || thu > 7) return null;
  const d = new Date(`${tu}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  const iso = ((d.getUTCDay() + 6) % 7) + 1;
  d.setUTCDate(d.getUTCDate() + ((thu - iso + 7) % 7));
  return d.toISOString().slice(0, 10);
}

/** Văn bản trong iCalendar: thoát \ ; , và xuống dòng; bỏ ký tự điều khiển. */
export function thoat(s: string): string {
  return s
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r\n|\r|\n/g, "\\n");
}

/** Gập dòng dài 75 byte UTF-8 (không cắt giữa một ký tự), dòng tiếp bắt đầu bằng một dấu cách. */
export function gap(dong: string): string {
  const enc = new TextEncoder();
  if (enc.encode(dong).length <= 75) return dong;
  const ra: string[] = [];
  let cur = "";
  let n = 0;
  for (const ch of dong) {
    const b = enc.encode(ch).length;
    const tran = ra.length === 0 ? 75 : 74;
    if (n + b > tran) {
      ra.push(cur);
      cur = "";
      n = 0;
    }
    cur += ch;
    n += b;
  }
  ra.push(cur);
  return ra.join("\r\n ");
}

const ngayGon = (iso: string) => iso.replace(/-/g, "");
const gioGon = (hhmm: string) => `${hhmm.replace(":", "")}00`;
const congNgay = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const dauThoiGian = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export type NhanIcs = { tenLich: string; vai: Record<MucLich["vai"], string>; moTa: (m: MucLich) => string };

/** Dựng tệp .ics. `bay` là thời điểm tạo (DTSTAMP). Mục sai (thứ hoặc giờ không hợp lệ) bị bỏ qua. */
export function taoIcs(l: LichCuaToi, nhan: NhanIcs, bay: Date = new Date()): string {
  const d: string[] = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ClubMatch//Lich CLB//VI", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    `X-WR-CALNAME:${thoat(nhan.tenLich)}`, `X-WR-TIMEZONE:${MUI_GIO}`,
    "BEGIN:VTIMEZONE", `TZID:${MUI_GIO}`, "BEGIN:STANDARD", "DTSTART:19700101T000000", "TZOFFSETFROM:+0700", "TZOFFSETTO:+0700",
    "TZNAME:ICT", "END:STANDARD", "END:VTIMEZONE",
  ];
  const until = `${ngayGon(l.den)}T165959Z`; // 23:59:59 giờ Việt Nam của ngày cuối
  const stamp = dauThoiGian(bay);
  for (const m of l.muc) {
    const dau = ngayDauTien(l.tu, m.thu);
    if (!dau || dau > l.den || !NGAY.test(l.den)) continue;
    const coGio = m.bat_dau !== null && m.ket_thuc !== null;
    if (coGio && (!GIO.test(m.bat_dau as string) || !GIO.test(m.ket_thuc as string) || (m.ket_thuc as string) <= (m.bat_dau as string))) continue;
    d.push("BEGIN:VEVENT", `UID:${l.term.id}-${m.club_id}-${m.vai}@clubmatch`, `DTSTAMP:${stamp}`);
    if (coGio) {
      d.push(`DTSTART;TZID=${MUI_GIO}:${ngayGon(dau)}T${gioGon(m.bat_dau as string)}`, `DTEND;TZID=${MUI_GIO}:${ngayGon(dau)}T${gioGon(m.ket_thuc as string)}`);
    } else {
      d.push(`DTSTART;VALUE=DATE:${ngayGon(dau)}`, `DTEND;VALUE=DATE:${ngayGon(congNgay(dau, 1))}`);
    }
    d.push(`RRULE:FREQ=WEEKLY;BYDAY=${BYDAY[m.thu]};UNTIL=${until}`);
    // BN1: chỉ những ngày thật sự là một lần lặp của sự kiện này.
    const nghi = (m.nghi ?? []).map((n) => n.ngay).filter((n) => NGAY.test(n) && n >= dau && n <= l.den && ngayDauTien(n, m.thu) === n);
    if (nghi.length > 0) {
      d.push(coGio
        ? `EXDATE;TZID=${MUI_GIO}:${nghi.map((n) => `${ngayGon(n)}T${gioGon(m.bat_dau as string)}`).join(",")}`
        : `EXDATE;VALUE=DATE:${nghi.map(ngayGon).join(",")}`);
    }
    d.push(
      `SUMMARY:${thoat(`${m.club_name} (${nhan.vai[m.vai]})`)}`,
      `DESCRIPTION:${thoat(nhan.moTa(m))}`, "TRANSP:OPAQUE", "END:VEVENT");
  }
  d.push("END:VCALENDAR");
  return `${d.map(gap).join("\r\n")}\r\n`;
}

/** Tên tệp an toàn (ASCII) cho Content-Disposition. */
export function tenTepIcs(tenHocKy: string): string {
  const ascii = tenHocKy.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
    .replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  return `lich-clb-${ascii || "hoc-ky"}.ics`;
}

export function docLichCuaToi(rest: Rest, termId: string): Promise<Kq<LichCuaToi>> {
  return rest.rpc<LichCuaToi>("lich_cua_toi", { p_term: termId });
}

export function docLichHocKy(rest: Rest, termId: string): Promise<Kq<LichHocKy>> {
  return rest.rpc<LichHocKy>("lich_hoc_ky", { p_term: termId });
}
