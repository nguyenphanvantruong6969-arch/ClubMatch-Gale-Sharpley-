"use client";

import { useLayoutEffect, useState, type MouseEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { getPathname, usePathname } from "@/i18n/navigation";
import { LOCALES } from "@/i18n/config";

/**
 * Language switch = plain links to the same page in the other language (the URL is the source of truth).
 * UI13: switching keeps the scroll position and does not replay entrance animations, so the page stays put and only
 * the words change. A language change re-renders the whole tree (and `<html>`), so the click only notes the scroll
 * position; the NEW tree's layout effect (before its first paint) sets `html[data-giu-yen]` and scrolls back.
 * PX23: the two languages cross-fade (View Transition). The flag stays until the next real page change: clearing it on
 * a timer made every entrance animation replay about a second after the switch.
 * Uses next/link with the final path: the next-intl Link never prefetches a language change and sends vi through `/vi` plus a redirect.
 */
type DoiNgonNgu = { y: number; t: number; xong?: () => void };
/** Trang mới tới muộn hơn mức này thì thôi giữ hình cũ, để trang không bị đứng. */
const CHO_TRANG_MOI = 400;
const KHOA = "__cmDoiNgonNgu";

/** Ghi vị trí cuộn; nếu trình duyệt có View Transition thì giữ hình cũ tới khi trang mới sẵn sàng rồi mờ dần sang. */
function chuyen(e: MouseEvent, di: () => void) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const g: DoiNgonNgu = { y: window.scrollY, t: Date.now() };
  (window as unknown as Record<string, DoiNgonNgu>)[KHOA] = g;
  if (typeof document.startViewTransition !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  e.preventDefault();
  document.startViewTransition(() => new Promise<void>((xong) => {
    document.documentElement.dataset.giuYen = "";
    g.xong = xong;
    setTimeout(xong, CHO_TRANG_MOI);
    di();
  }));
}

export default function LocaleSwitch() {
  const t = useTranslations("lang");
  const current = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  // Chuột tới gần, chạm hoặc focus: tải sẵn cả trang của ngôn ngữ kia, để lúc bấm không phải chờ máy chủ. Không tải khi chưa ai cần.
  const [san, setSan] = useState(false);
  const taiSan = () => setSan(true);
  // `[org]` etc. on portal pages; the locale itself comes from the Link's `locale` prop.
  const params = Object.fromEntries(Object.entries(useParams<Record<string, string>>()).filter(([k]) => k !== "locale"));
  // Sang trang khác (không phải đổi ngôn ngữ): hiệu ứng vào trang chạy lại bình thường.
  useLayoutEffect(() => () => { delete document.documentElement.dataset.giuYen; }, [pathname]);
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
    const ve = () => { if (!dung && Math.abs(window.scrollY - g.y) > 2) window.scrollTo({ top: g.y, behavior: "instant" }); };
    ve();
    const h = setTimeout(() => g.xong?.(), 0);
    const raf = requestAnimationFrame(ve);
    const hen = [50, 150, 400].map((ms) => setTimeout(ve, ms));
    window.addEventListener("wheel", thoi, { once: true, passive: true });
    window.addEventListener("touchstart", thoi, { once: true, passive: true });
    window.addEventListener("keydown", thoi, { once: true });
    return () => {
      cancelAnimationFrame(raf);
      hen.forEach(clearTimeout);
      clearTimeout(h);
      window.removeEventListener("wheel", thoi);
      window.removeEventListener("touchstart", thoi);
      window.removeEventListener("keydown", thoi);
    };
  }, [current]);
  const duong = (l: (typeof LOCALES)[number]) => getPathname({ href: { pathname, params } as Parameters<typeof getPathname>[0]["href"], locale: l });
  return (
    <div role="group" aria-label={t("label")} className="lang-switch" onPointerEnter={taiSan} onTouchStart={taiSan} onFocus={taiSan}>
      {LOCALES.map((l) => (
        <Link
          key={l}
          href={duong(l)}
          scroll={false}
          prefetch={san && l !== current}
          onClick={(e) => {
            if (l !== current) chuyen(e, () => router.push(duong(l), { scroll: false }));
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
