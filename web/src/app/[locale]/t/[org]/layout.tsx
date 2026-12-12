import type { ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import { chanChuaDongY } from "@/lib/dong_y/chan";

/** A5: chưa đồng ý điều khoản và quyền riêng tư thì sang trang đồng ý trước khi vào cổng. */
export default async function Layout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  await chanChuaDongY(locale as Locale);
  return children;
}
