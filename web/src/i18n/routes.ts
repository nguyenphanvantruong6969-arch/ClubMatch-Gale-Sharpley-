/**
 * One table for every public page. The key is the internal route (the folder under src/app/[locale]);
 * the value is the URL a visitor sees per language. vi is the default language and has no prefix: `/cach-hoat-dong`;
 * en is `/en/how-it-works`. Nav, sitemap and tests all read this table, so a URL cannot drift.
 */
export const PATHNAMES = {
  "/": "/",
  "/how-it-works": { vi: "/cach-hoat-dong", en: "/how-it-works" },
  "/demo": "/demo",
  "/research": { vi: "/nghien-cuu", en: "/research" },
  "/faq": { vi: "/hoi-dap", en: "/faq" },
  "/privacy": { vi: "/quyen-rieng-tu", en: "/privacy" },
  "/terms": { vi: "/dieu-khoan", en: "/terms" },
  "/contact": { vi: "/lien-he", en: "/contact" },
} as const;

export type AppPathname = keyof typeof PATHNAMES;

/** Pages in the main navigation, in order. Home is the logo; privacy/terms/contact live in the footer. */
export const NAV_PAGES = ["/how-it-works", "/demo", "/research", "/faq"] as const satisfies readonly AppPathname[];
export const FOOTER_PAGES = ["/privacy", "/terms", "/contact"] as const satisfies readonly AppPathname[];
