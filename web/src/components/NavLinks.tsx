"use client";

import { Link } from "@/i18n/navigation";
import { useTrang } from "@/lib/ngon_ngu/dung_trang";
import { NAV_PAGES } from "@/i18n/routes";
import ChuCoDinh from "./ChuCoDinh";

/** The main section links. `usePathname` returns the internal route, so `aria-current` works in both languages. */
export default function NavLinks() {
  const current = useTrang();
  return (
    <>
      {NAV_PAGES.map((href) => (
        <Link key={href} href={href} className="nav-link" aria-current={current === href ? "page" : undefined}>
          <ChuCoDinh khoa={href} />
        </Link>
      ))}
    </>
  );
}
