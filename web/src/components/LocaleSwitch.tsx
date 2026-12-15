"use client";

import { useLayoutEffect, type ComponentProps } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { Link, usePathname } from "@/i18n/navigation";
import { LOCALES } from "@/i18n/config";

/**
 * Language switch = plain links to the same page in the other language (the URL is the source of truth).
 * UI13: switching keeps the scroll position and does not replay entrance animations, so the page stays put and only
 * the words change. A language change re-renders the whole tree (and `<html>`), so the click only notes the scroll
 * position; the NEW tree's layout effect (before its first paint) sets `html[data-giu-yen]`, scrolls back, and clears
 * the flag a moment later.
 */
type DoiNgonNgu = { y: number; t: number };
const KHOA = "__cmDoiNgonNgu";

export default function LocaleSwitch() {
  const t = useTranslations("lang");
  const current = useLocale();
  const pathname = usePathname();
  // `[org]` etc. on portal pages; the locale itself comes from the Link's `locale` prop.
  const params = Object.fromEntries(Object.entries(useParams<Record<string, string>>()).filter(([k]) => k !== "locale"));
  useLayoutEffect(() => {
    const w = window as unknown as Record<string, DoiNgonNgu | undefined>;
    const g = w[KHOA];
    delete w[KHOA];
    if (!g || Date.now() - g.t > 5000) return;
    const goc = document.documentElement;
    goc.dataset.giuYen = "";
    // Next may scroll to the top after the new tree commits: restore a few times in the first 400 ms,
    // and stop as soon as the person scrolls themselves.
    let dung = false;
    const thoi = () => { dung = true; };
    const ve = () => { if (!dung && Math.abs(window.scrollY - g.y) > 2) window.scrollTo(0, g.y); };
    ve();
    const raf = requestAnimationFrame(ve);
    const hen = [50, 150, 400].map((ms) => setTimeout(ve, ms));
    window.addEventListener("wheel", thoi, { once: true, passive: true });
    window.addEventListener("touchstart", thoi, { once: true, passive: true });
    window.addEventListener("keydown", thoi, { once: true });
    const h = setTimeout(() => delete goc.dataset.giuYen, 1200);
    return () => {
      cancelAnimationFrame(raf);
      hen.forEach(clearTimeout);
      clearTimeout(h);
      window.removeEventListener("wheel", thoi);
      window.removeEventListener("touchstart", thoi);
      window.removeEventListener("keydown", thoi);
    };
  }, [current]);
  return (
    <div role="group" aria-label={t("label")} className="lang-switch">
      {LOCALES.map((l) => (
        <Link
          key={l}
          href={{ pathname, params } as ComponentProps<typeof Link>["href"]}
          locale={l}
          scroll={false}
          onClick={() => {
            if (l !== current) (window as unknown as Record<string, DoiNgonNgu>)[KHOA] = { y: window.scrollY, t: Date.now() };
          }}
          lang={l}
          hrefLang={l}
          aria-current={current === l ? "true" : undefined}
          aria-label={t(l)}
        >
          {l.toUpperCase()}
        </Link>
      ))}
    </div>
  );
}
