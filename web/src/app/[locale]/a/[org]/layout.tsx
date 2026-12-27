import { getLocale } from "next-intl/server";
import type { ReactNode } from "react";
import KhungCong from "@/components/trang/KhungCong";
import MucQuanTri from "@/components/MucQuanTri";
import { passkeyBat } from "@/lib/passkey/cau_hinh";
import BangLenhCong from "@/components/bang_lenh/BangLenhCong";
import ToastCong from "@/components/ui/ToastCong";

/** A6: dải báo chế độ chỉ đọc. A5: chưa đồng ý điều khoản và quyền riêng tư thì sang trang đồng ý trước khi vào cổng. PX29: khung chờ hiện trong lúc soát (KhungCong). */
export default async function Layout({ children, params }: { children: ReactNode; params: Promise<{ org: string }> }) {
  const { org } = await params;
  const locale = await getLocale();
  return (
    <ToastCong>
      <KhungCong locale={locale} cong="a" ben={<MucQuanTri passkey={passkeyBat()} />}>
        {children}
        <BangLenhCong vaiTro="a" locale={locale} org={org} />
      </KhungCong>
    </ToastCong>
  );
}
