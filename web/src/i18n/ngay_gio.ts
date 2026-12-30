import type { ReactNode } from "react";
import { giuChu, ngonNguKia } from "./giu_cho";

type Kieu = Intl.DateTimeFormatOptions;
type Ngay = string | number | Date | null | undefined;
export type NgayGio = {
  /** Ngày giờ viết theo ngôn ngữ đang xem, hoặc theo `l` (trong `t.ghep((t, l) => …)`). Không có ngày thì là chuỗi rỗng. */
  (d: Ngay, l?: string): string;
  /** Ngày giờ đứng riêng một ô: chừa chỗ cho cách viết của ngôn ngữ kia («20/12/26» và «20/12/2026» rộng khác nhau). */
  giu: (d: Ngay) => ReactNode;
};

/** NM6 (Truong, 2026-12-30): ngày viết đủ DD/MM/YYYY, vd. 02/01/2027, không viết 2/1/27 hay 2 thg 1, 2027. */
const NGAY = { day: "2-digit", month: "2-digit", year: "numeric" } as const;
export function ngayDu({ dateStyle, timeStyle, ...con }: Kieu): Kieu {
  if (dateStyle !== "short" && dateStyle !== "medium") return { ...con, ...(dateStyle && { dateStyle }), ...(timeStyle && { timeStyle }) };
  return { ...con, ...NGAY, ...(timeStyle && { hour: "2-digit", minute: "2-digit" }) };
}

/** Mọi ngày giờ trên trang đi qua đây. `kieu` có thể là hàm khi hai ngôn ngữ dùng kiểu khác nhau. */
export function ngayGio(locale: string, kieu: Kieu | ((l: string) => Kieu)): NgayGio {
  const san = new Map<string, Intl.DateTimeFormat>();
  const f = (d: Ngay, l: string = locale) => {
    if (d === null || d === undefined || d === "") return "";
    let m = san.get(l);
    if (!m) san.set(l, (m = new Intl.DateTimeFormat(l === "vi" ? "vi-VN" : "en-GB", ngayDu(typeof kieu === "function" ? kieu(l) : kieu))));
    return m.format(new Date(d));
  };
  return Object.assign(f, { giu: (d: Ngay) => giuChu(f(d), f(d, ngonNguKia(locale)), locale) });
}
