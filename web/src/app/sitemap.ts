import type { MetadataRoute } from "next";
import { LOCALES, SITE_URL } from "@/i18n/config";
import { PATHNAMES, type AppPathname } from "@/i18n/routes";
import { urlOf } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return (Object.keys(PATHNAMES) as AppPathname[]).flatMap((route) =>
    LOCALES.map((locale) => ({
      url: `${SITE_URL}${urlOf(route, locale)}`,
      alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, `${SITE_URL}${urlOf(route, l)}`])) },
    })),
  );
}
