import type { ReactNode } from "react";
import VachTab from "@/components/VachTab";
import { LienKetThuong as Link } from "./LienKetYDinh";

/** Thanh mục nhỏ trong mỗi cổng (UI3): vài liên kết, mục đang xem có `aria-current="page"` và gạch chân, không chỉ dựa vào màu. */
export type TabCong = { href: string; nhan: ReactNode; hienTai: boolean; hinh?: ReactNode };

/** `rong`: cổng quản trị có hai cột nên giữ bề rộng; học sinh và giáo viên đọc trong một cột (NH4). */
export default function PortalTabs({ nhanVung, muc, rong }: { nhanVung: string; muc: TabCong[]; rong?: boolean }) {
  return (
    <nav className={rong ? "portal-tabs tab-cong tab-rong" : "portal-tabs tab-cong"} aria-label={nhanVung}>
      {muc.map((m, i) => (
        // UI11: chuyển trang phía client. AU3: rê, focus hoặc chạm thì tải trước cả trang (GL9 giữ nguyên lúc trang vừa mở), nên đổi tab không qua khung chờ.
        <Link key={i} href={m.href} prefetch={true} aria-current={m.hienTai ? "page" : undefined}>
          {m.hinh}
          {m.nhan}
        </Link>
      ))}
      <VachTab />
    </nav>
  );
}
