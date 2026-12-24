"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

type Props = Omit<ComponentProps<"a">, "href"> & { href: string };

/**
 * PX29 (luật L18): liên kết giữa các trang trong app. Chuyển trang không nạp lại cả trang, nên skeleton của trang sau hiện ngay khi bấm.
 * - `href` đã có tiền tố ngôn ngữ (từ `hrefCong`), như PortalTabs.
 * - Chỉ lối về và nút chính được tải trước; hàng trong danh sách đợi tới khi rê chuột, chạm hoặc focus, để một danh sách dài không gửi hàng chục yêu cầu.
 * - Cùng một trang, chỉ khác tham số (lọc, đổi ngày): nạp lại cả trang như trước. Nếu không, ô nhập và trạng thái của ngày cũ sẽ còn nguyên.
 * Tệp tải về và `/api/...` vẫn dùng thẻ `a`.
 */
export default function LienKet({ href, className, ...con }: Props) {
  const [sapBam, setSapBam] = useState(false);
  const taiTruoc = sapBam || /\b(crumb|btn-primary)\b/.test(className ?? "");
  const san = () => setSapBam(true);
  return (
    <Link
      {...con}
      href={href}
      className={className}
      prefetch={taiTruoc ? null : false}
      onPointerEnter={san}
      onTouchStart={san}
      onFocus={san}
      onNavigate={(e) => {
        const dich = new URL(href, location.href);
        if (dich.pathname !== location.pathname || dich.search === location.search) return;
        e.preventDefault();
        location.assign(dich.href);
      }}
    />
  );
}
