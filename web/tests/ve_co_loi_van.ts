/** Dựng thành chuỗi trong bộ cung cấp lời văn, như trang thật: cần khi cây có thành phần client dùng `useTranslations` (NM6: ô ngày). */
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import en from "../messages/en.json";
import viMsg from "../messages/vi.json";

export const bocLoiVan = (children: ReactNode, locale = "vi") =>
  createElement(NextIntlClientProvider, { locale, messages: (locale === "en" ? en : viMsg) as never, timeZone: "Asia/Ho_Chi_Minh" } as never, children);
export const veChuoi = (n: ReactNode, locale = "vi") => renderToStaticMarkup(bocLoiVan(n, locale));
