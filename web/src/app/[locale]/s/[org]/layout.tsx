import { getLocale } from "next-intl/server";
import type { ReactNode } from "react";
import KhungCong from "@/components/trang/KhungCong";
import DaiKetQua from "@/components/ket_qua/DaiKetQua";
import GoiYGan from "@/components/vao/GoiYGan";
import { hrefCong } from "@/lib/portal/dieu_huong";
import ToastCong from "@/components/ui/ToastCong";

/** A6: dải báo chế độ chỉ đọc. C2: dải báo kết quả đã công bố. A5: chưa đồng ý điều khoản và quyền riêng tư thì sang trang đồng ý trước khi vào cổng. PX29: khung chờ hiện trong lúc soát (KhungCong). */
export default async function Layout({ children, params }: { children: ReactNode; params: Promise<{ org: string }> }) {
  const { org } = await params;
  const locale = await getLocale();
  return (
    <ToastCong>
      <KhungCong locale={locale} cong="s">
        <GoiYGan locale={locale} ve={hrefCong(locale, `/s/${org}`)} />
        <DaiKetQua locale={locale} org={org} />
        {children}
      </KhungCong>
    </ToastCong>
  );
}
