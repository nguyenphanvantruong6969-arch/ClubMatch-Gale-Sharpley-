import createMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { refreshSession } from "./lib/supabase/proxy";

const intl = createMiddleware(routing);

export default async function proxy(request: NextRequest) {
  return refreshSession(request, intl(request));
}

export const config = {
  // Everything except API routes, Next internals and files with an extension (sitemap.xml, robots.txt, logo.svg...).
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
