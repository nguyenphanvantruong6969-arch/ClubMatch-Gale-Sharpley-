export const LOCALES = ["vi", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "vi";

export function isLocale(value: string | undefined): value is Locale {
  return value !== undefined && (LOCALES as readonly string[]).includes(value);
}

/**
 * NN1: một trang, hai ngôn ngữ. Mọi địa chỉ (`/hoi-dap`, `/en/faq`) được proxy đưa về CÙNG một cây trang `/${DOAN_CHUNG}/faq`, nên với
 * React đó là cùng một trang: đổi VI / EN chỉ thay chữ, không dựng lại gì. Vì vậy `params.locale` luôn là giá trị này,
 * KHÔNG phải ngôn ngữ; trang lấy ngôn ngữ bằng `getLocale()` / `useLocale()` (proxy ghi vào header của yêu cầu).
 */
export const DOAN_CHUNG = "web";

/** Origin used for canonical links, Open Graph and the sitemap. Override with NEXT_PUBLIC_SITE_URL.
 * GL3: `clubmatch.vercel.app` (không có «-mauve») là trang của người khác, không bao giờ dùng làm giá trị dự phòng. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://clubmatch-mauve.vercel.app";
