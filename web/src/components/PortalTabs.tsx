import type { ReactNode } from "react";
import { LienKetThuong as Link } from "./LienKetYDinh";

/** Thanh mục nhỏ trong mỗi cổng (UI3): vài liên kết, mục đang xem có `aria-current="page"` và gạch chân, không chỉ dựa vào màu. */
export type TabCong = { href: string; nhan: ReactNode; hienTai: boolean; hinh?: ReactNode };

export default function PortalTabs({ nhanVung, muc }: { nhanVung: string; muc: TabCong[] }) {
  return (
    <nav className="portal-tabs tab-cong" aria-label={nhanVung}>
      {muc.map((m, i) => (
        // UI11: chuyển trang phía client (không nạp lại cả trang; GL9: tải trước khi tỏ ý).
        <Link key={i} href={m.href} aria-current={m.hienTai ? "page" : undefined}>
          {m.hinh}
          {m.nhan}
        </Link>
      ))}
    </nav>
  );
}
