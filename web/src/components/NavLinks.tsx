"use client";

import { Link } from "@/i18n/navigation";
import { useTrang } from "@/lib/ngon_ngu/dung_trang";
import { NAV_PAGES } from "@/i18n/routes";
import ChuCoDinh from "./ChuCoDinh";
import HinhDi from "./ui/HinhDi";
import { useCong } from "@/lib/portal/dung_cong";
import type { TenHinh } from "@/lib/giao_dien/hinh_di";

const HINH: Record<(typeof NAV_PAGES)[number], TenHinh> = { "/how-it-works": "cachHoatDong", "/demo": "chayThu", "/faq": "hoiDap" };

/** The main section links. `usePathname` returns the internal route, so `aria-current` works in both languages. */
/** BT2: `coHinh` cho menu điện thoại; thanh trên cùng ở màn rộng giữ chữ thôi vì chật. */
export default function NavLinks({ coHinh = false }: { coHinh?: boolean }) {
  const current = useTrang();
  const cong = useCong();
  // BT3: đã vào cổng thì đầu trang chỉ còn việc của cổng; bốn mục giới thiệu web ở lại các trang công khai.
  if (cong) return null;
  return (
    <>
      {NAV_PAGES.map((href) => (
        <Link key={href} href={href} className="nav-link" aria-current={current === href ? "page" : undefined}>
          {coHinh && <HinhDi ten={HINH[href]} />}
          <ChuCoDinh khoa={href} />
        </Link>
      ))}
    </>
  );
}
