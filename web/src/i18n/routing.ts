import { defineRouting } from "next-intl/routing";
import { DEFAULT_LOCALE, LOCALES } from "./config";
import { PATHNAMES } from "./routes";

export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "as-needed",
  // The URL decides the language (shareable, indexable). No guess from Accept-Language. The language a person picked
  // with the VI / EN switch is remembered by our own cookie (NN1, lib/ngon_ngu/nho.ts), not by next-intl.
  localeDetection: false,
  localeCookie: false,
  pathnames: PATHNAMES,
});
