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

/** Mọi ngày giờ trên trang đi qua đây. `kieu` có thể là hàm khi hai ngôn ngữ dùng kiểu khác nhau. */
export function ngayGio(locale: string, kieu: Kieu | ((l: string) => Kieu)): NgayGio {
  const san = new Map<string, Intl.DateTimeFormat>();
  const f = (d: Ngay, l: string = locale) => {
    if (d === null || d === undefined || d === "") return "";
    let m = san.get(l);
    if (!m) san.set(l, (m = new Intl.DateTimeFormat(l === "vi" ? "vi-VN" : "en-GB", typeof kieu === "function" ? kieu(l) : kieu)));
    return m.format(new Date(d));
  };
  return Object.assign(f, { giu: (d: Ngay) => giuChu(f(d), f(d, ngonNguKia(locale)), locale) });
}
