"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "@/i18n/dich";
import { useTrang } from "@/lib/ngon_ngu/dung_trang";
import ChuyenCheDo from "./ChuyenCheDo";
import LocaleSwitch from "./LocaleSwitch";
import MucQuanTri from "./MucQuanTri";
import NavLinks from "./NavLinks";
import TaiKhoanNav from "./TaiKhoanNav";
import { useCong } from "@/lib/portal/dung_cong";

/** Narrow-screen menu: a native `popover` (light dismiss and Esc for free); we only close it after navigation. */
export default function MenuPopover({ passkey = false }: { passkey?: boolean }) {
  const t = useTranslations("nav");
  const tc = useTranslations("px2");
  const tl = useTranslations("lang");
  const pathname = useTrang();
  const cong = useCong();
  const pop = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = pop.current;
    if (el?.matches(":popover-open")) el.hidePopover();
  }, [pathname]);

  return (
    <>
      <button type="button" className="menu-btn" popoverTarget="site-menu" aria-label={t("menu")}>
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <path d="M3 6h14M3 10h14M3 14h14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="menu-label">{t.giu("menu")}</span>
      </button>
      <nav id="site-menu" ref={pop} popover="auto" className="menu-pop" aria-label={t("label")}>
        {cong?.vai === "a" ? <MucQuanTri passkey={passkey} /> : <NavLinks coHinh />}
        <TaiKhoanNav kieu="menu" />
        <div className="menu-caidat">
          <div className="menu-hang"><span>{tc.giu("nhan")}</span><ChuyenCheDo /></div>
          <div className="menu-hang"><span>{tl.giu("label")}</span><LocaleSwitch /></div>
        </div>
      </nav>
    </>
  );
}
