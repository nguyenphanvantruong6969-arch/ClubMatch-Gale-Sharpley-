import type { ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import BangChiDoc from "@/components/BangChiDoc";
import DaiKetQua from "@/components/ket_qua/DaiKetQua";
import ChuongThongBao from "@/components/thong_bao/ChuongThongBao";
import GoiYGan from "@/components/vao/GoiYGan";
import { hrefCong } from "@/lib/portal/dieu_huong";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import ToastCong from "@/components/ui/ToastCong";

/** A6: dải báo chế độ chỉ đọc. C2: dải báo kết quả đã công bố. A5: chưa đồng ý điều khoản và quyền riêng tư thì sang trang đồng ý trước khi vào cổng. */
export default async function Layout({ children, params }: { children: ReactNode; params: Promise<{ locale: string; org: string }> }) {
  const { locale, org } = await params;
  await chanChuaDongY(locale as Locale);
  return (
    <ToastCong>
      <BangChiDoc locale={locale} />
      <ChuongThongBao locale={locale} />
      <GoiYGan locale={locale} ve={hrefCong(locale, `/s/${org}`)} />
      <DaiKetQua locale={locale} org={org} />
      {children}
    </ToastCong>
  );
}
