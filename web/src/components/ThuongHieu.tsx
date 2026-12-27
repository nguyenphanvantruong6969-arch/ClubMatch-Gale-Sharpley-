"use client";

import type { ReactNode } from "react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useTrang } from "@/lib/ngon_ngu/dung_trang";
import { hrefCong } from "@/lib/portal/dieu_huong";
import { congCua } from "@/lib/portal/muc_dieu_huong";
import { LienKetThuong } from "./LienKetYDinh";

/** BT3: logo đưa về đầu nơi đang đứng: trong cổng là trang chính của cổng, ngoài cổng là trang chủ. */
export default function ThuongHieu({ children }: { children: ReactNode }) {
  const locale = useLocale();
  const cong = congCua(useTrang());
  return cong
    ? <LienKetThuong href={hrefCong(locale, `/${cong.vai}/${cong.org}`)} className="brand">{children}</LienKetThuong>
    : <Link href="/" className="brand">{children}</Link>;
}
