import { getLocale } from "next-intl/server";
import type { ReactNode } from "react";
import KhungCong from "@/components/trang/KhungCong";
import GoiYGan from "@/components/vao/GoiYGan";
import { hrefCong } from "@/lib/portal/dieu_huong";
import BangLenhCong from "@/components/bang_lenh/BangLenhCong";
import ToastCong from "@/components/ui/ToastCong";

/** A6: dải báo chế độ chỉ đọc. A5: chưa đồng ý điều khoản và quyền riêng tư thì sang trang đồng ý trước khi vào cổng. PX29: khung chờ hiện trong lúc soát (KhungCong). */
export default async function Layout({ children, params }: { children: ReactNode; params: Promise<{ org: string }> }) {
  const { org } = await params;
  const locale = await getLocale();
  return (
    <ToastCong>
      <KhungCong locale={locale} cong="t">
        <GoiYGan locale={locale} ve={hrefCong(locale, `/t/${org}`)} />
        {children}
        <BangLenhCong vaiTro="t" locale={locale} org={org} />
      </KhungCong>
    </ToastCong>
  );
}
