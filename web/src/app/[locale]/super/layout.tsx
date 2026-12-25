import { getLocale } from "next-intl/server";
import type { ReactNode } from "react";
import KhungCong from "@/components/trang/KhungCong";

/** A6: dải báo chế độ chỉ đọc. A5: chưa đồng ý điều khoản và quyền riêng tư thì sang trang đồng ý trước khi vào cổng. PX29: khung chờ hiện trong lúc soát (KhungCong). */
export default async function Layout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  return (
    <KhungCong locale={locale} khoa="super">{children}</KhungCong>
  );
}
