import { defineRouting } from "next-intl/routing";
import { DEFAULT_LOCALE, LOCALES } from "./config";
import { PATHNAMES } from "./routes";

export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "as-needed",
  // The URL decides the language (shareable, indexable). No cookie, no Accept-Language redirect.
  localeDetection: false,
  localeCookie: false,
  pathnames: PATHNAMES,
});
