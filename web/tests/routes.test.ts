import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import vi from "../messages/vi.json";
import { FOOTER_PAGES, NAV_PAGES, PATHNAMES } from "../src/i18n/routes";

const APP = join(__dirname, "..", "src", "app", "[locale]");
const pageFile = (route: string) => join(APP, route === "/" ? "" : route, "page.tsx");

describe("routes", () => {
  it("every route has a page file", () => {
    for (const route of Object.keys(PATHNAMES)) expect(existsSync(pageFile(route)), route).toBe(true);
  });
  it("every nav and footer link points at a known route", () => {
    for (const href of [...NAV_PAGES, ...FOOTER_PAGES]) expect(href in PATHNAMES, href).toBe(true);
  });
  it("vi and en URLs are unique per language and start with a slash", () => {
    for (const lang of ["vi", "en"] as const) {
      const urls = Object.values(PATHNAMES).map((v) => (typeof v === "string" ? v : v[lang]));
      expect(new Set(urls).size).toBe(urls.length);
      for (const u of urls) expect(u.startsWith("/")).toBe(true);
    }
  });
  it("every route has a title and description in both languages", () => {
    for (const m of [vi, en] as Array<{ meta: Record<string, { title: string; description: string }> }>) {
      for (const route of Object.keys(PATHNAMES)) {
        expect(m.meta[route]?.title, route).toBeTruthy();
        expect(m.meta[route]?.description, route).toBeTruthy();
      }
    }
  });
  it("nav and footer labels exist in both languages", () => {
    for (const m of [vi, en] as Array<{ nav: Record<string, string>; footer: { links: Record<string, string> } }>) {
      for (const h of NAV_PAGES) expect(m.nav[h], h).toBeTruthy();
      for (const h of FOOTER_PAGES) expect(m.footer.links[h], h).toBeTruthy();
    }
  });
});
