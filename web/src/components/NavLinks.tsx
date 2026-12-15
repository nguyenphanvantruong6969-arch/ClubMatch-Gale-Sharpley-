"use client";

import { Link, usePathname } from "@/i18n/navigation";
import { NAV_PAGES } from "@/i18n/routes";
import ChuCoDinh from "./ChuCoDinh";

/** The main section links. `usePathname` returns the internal route, so `aria-current` works in both languages. */
export default function NavLinks() {
  const current = usePathname();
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
