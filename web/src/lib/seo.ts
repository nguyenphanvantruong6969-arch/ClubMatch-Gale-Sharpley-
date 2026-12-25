import type { Metadata } from "next";
import { getTranslations } from "@/i18n/dich_may_chu";
import { LOCALES, SITE_URL, type Locale } from "@/i18n/config";
import { getPathname } from "@/i18n/navigation";
import type { AppPathname, StaticPathname } from "@/i18n/routes";

/** Absolute-path URL of an internal route in a language (`/en/faq`, `/hoi-dap`). */
export function urlOf(route: StaticPathname, locale: Locale): string {
  return getPathname({ href: route, locale });
}

/** Title, description, canonical, hreflang alternates and Open Graph for one page. Copy lives in messages `meta.<route>`. */
export async function pageMetadata(locale: string, route: StaticPathname): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "meta" });
  const loc = locale as Locale;
  const title = t(`${route}.title`);
  const description = t(`${route}.description`);
  const languages = Object.fromEntries(LOCALES.map((l) => [l, urlOf(route, l)]));
  return {
    title: route === "/" ? { absolute: title } : title,
    description,
    alternates: { canonical: urlOf(route, loc), languages },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}${urlOf(route, loc)}`,
      type: "website",
      locale: loc === "vi" ? "vi_VN" : "en_US",
    },
  };
}

/** Metadata for a page behind sign-in: a title, and no indexing. */
export async function privateMetadata(locale: string, route: AppPathname): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t(`${route}.title`), robots: { index: false, follow: false } };
}
