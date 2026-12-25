// NN1: địa chỉ của cùng một trang ở ngôn ngữ kia. Thuần (không đụng `window`, `next/*`), nên proxy, trình duyệt và test dùng chung.
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/i18n/config";
import { PATHNAMES } from "@/i18n/routes";

const cat = (duong: string) => duong.split("/").filter(Boolean);

/** Ngôn ngữ mà một địa chỉ nói tới: `/en/...` là en, còn lại là ngôn ngữ mặc định. */
export function ngonNguCuaDuong(duong: string): Locale {
  const dau = cat(duong)[0];
  return isLocale(dau) ? dau : DEFAULT_LOCALE;
}

/** Bỏ tiền tố ngôn ngữ: `/en/faq` thành `/faq`, `/en` thành `/`. */
export function boNgonNgu(duong: string): string {
  const doan = cat(duong);
  return `/${(isLocale(doan[0]) ? doan.slice(1) : doan).join("/")}`;
}

/** Khớp `/tu-kiem/[term]` với đường thật; trả giá trị của từng chỗ `[...]`, không khớp thì null. */
function khop(mau: string, duong: string): Record<string, string> | null {
  const [m, d] = [cat(mau), cat(duong)];
  if (m.length !== d.length) return null;
  const ra: Record<string, string> = {};
  for (let i = 0; i < m.length; i++) {
    if (m[i].startsWith("[")) ra[m[i]] = d[i];
    else if (m[i] !== d[i]) return null;
  }
  return ra;
}

const mauCua = (trang: keyof typeof PATHNAMES, l: Locale): string => {
  const v = PATHNAMES[trang];
  return typeof v === "string" ? v : v[l];
};

/** Tên trang bên trong của một địa chỉ (`/hoi-dap` và `/en/faq` đều là `/faq`). Trang không có trong bảng: đường đã bỏ tiền tố. */
export function trangCuaDuong(duong: string): string {
  const [l, tran] = [ngonNguCuaDuong(duong), boNgonNgu(duong)];
  return (Object.keys(PATHNAMES) as (keyof typeof PATHNAMES)[]).find((k) => khop(mauCua(k, l), tran)) ?? tran;
}

/** Cùng một trang ở ngôn ngữ `l`. Trang không có trong bảng (các trang trong cổng) chỉ khác tiền tố. */
export function doiDuong(duong: string, l: Locale): string {
  const [cu, tran] = [ngonNguCuaDuong(duong), boNgonNgu(duong)];
  let moi = tran;
  for (const k of Object.keys(PATHNAMES) as (keyof typeof PATHNAMES)[]) {
    const gt = khop(mauCua(k, cu), tran);
    if (!gt) continue;
    moi = `/${cat(mauCua(k, l)).map((x) => gt[x] ?? x).join("/")}`;
    break;
  }
  return l === DEFAULT_LOCALE ? moi : `/${l}${moi === "/" ? "" : moi}`;
}

/** Đổi tiền tố `/vi`, `/en` của đường bên trong (do next-intl viết) thành đoạn chung. */
export function duongChung(duong: string, doanChung: string): string {
  return `/${[doanChung, ...cat(boNgonNgu(duong))].join("/")}`;
}

