import type { ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import BangChiDoc from "@/components/BangChiDoc";
import ChuongThongBao from "@/components/thong_bao/ChuongThongBao";
import GoiYGan from "@/components/vao/GoiYGan";
import { hrefCong } from "@/lib/portal/dieu_huong";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import BangLenhCong from "@/components/bang_lenh/BangLenhCong";
import ToastCong from "@/components/ui/ToastCong";

/** A6: dải báo chế độ chỉ đọc. A5: chưa đồng ý điều khoản và quyền riêng tư thì sang trang đồng ý trước khi vào cổng. */
export default async function Layout({ children, params }: { children: ReactNode; params: Promise<{ locale: string; org: string }> }) {
  const { locale, org } = await params;
  await chanChuaDongY(locale as Locale);
  return (
    <ToastCong>
      <BangChiDoc locale={locale} />
      <ChuongThongBao locale={locale} />
      <GoiYGan locale={locale} ve={hrefCong(locale, `/t/${org}`)} />
      {children}
      <BangLenhCong vaiTro="t" locale={locale} org={org} />
    </ToastCong>
  );
}
