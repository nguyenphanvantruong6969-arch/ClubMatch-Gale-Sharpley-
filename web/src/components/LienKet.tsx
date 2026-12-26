"use client";

import type { ComponentProps } from "react";
import { LienKetThuong } from "./LienKetYDinh";

type Props = Omit<ComponentProps<"a">, "href"> & { href: string };

/**
 * PX29 (luật L18): liên kết giữa các trang trong app. Chuyển trang không nạp lại cả trang, nên skeleton của trang sau hiện ngay khi bấm.
 * - `href` đã có tiền tố ngôn ngữ (từ `hrefCong`), như PortalTabs.
 * - GL9: chỉ tải trước khi người dùng rê chuột, chạm hoặc focus (LienKetYDinh).
 * - Cùng một trang, chỉ khác tham số (lọc, đổi ngày): nạp lại cả trang như trước. Nếu không, ô nhập và trạng thái của ngày cũ sẽ còn nguyên.
 * Tệp tải về và `/api/...` vẫn dùng thẻ `a`.
 */
export default function LienKet({ href, className, ...con }: Props) {
  return (
    <LienKetThuong
      {...con}
      href={href}
      className={className}
      onNavigate={(e) => {
        const dich = new URL(href, location.href);
        if (dich.pathname !== location.pathname || dich.search === location.search) return;
        e.preventDefault();
        location.assign(dich.href);
      }}
    />
  );
}
