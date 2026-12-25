import type { ReactNode } from "react";
import Link from "next/link";

/** Thanh mục nhỏ trong mỗi cổng (UI3): vài liên kết, mục đang xem có `aria-current="page"` và gạch chân, không chỉ dựa vào màu. */
export type TabCong = { href: string; nhan: ReactNode; hienTai: boolean };

export default function PortalTabs({ nhanVung, muc }: { nhanVung: string; muc: TabCong[] }) {
  return (
    <nav className="portal-tabs" aria-label={nhanVung}>
      {muc.map((m, i) => (
        // UI11: chuyển trang phía client (tải trước, không nạp lại cả trang).
        <Link key={i} href={m.href} aria-current={m.hienTai ? "page" : undefined}>
          {m.nhan}
        </Link>
      ))}
    </nav>
  );
}
