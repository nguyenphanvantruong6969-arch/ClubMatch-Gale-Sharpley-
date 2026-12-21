import createMiddleware from "next-intl/middleware";
import { NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { refreshSession } from "./lib/auth/proxy";
import { dungCsp, ganVaoYeuCau, taoNonce } from "./lib/bao_mat/csp";

const intl = createMiddleware(routing);

export default async function proxy(request: NextRequest) {
  // BM6: mỗi trang một nonce. Next đọc nonce từ header CSP của YÊU CẦU và gắn vào mọi script của nó.
  const nonce = taoNonce();
  const csp = dungCsp({
    nonce,
    dev: process.env.NODE_ENV === "development",
    posthogHost: process.env.NEXT_PUBLIC_POSTHOG_HOST,
  });
  const them = { "content-security-policy": csp, "x-nonce": nonce };
  const headers = new Headers(request.headers);
  for (const [k, v] of Object.entries(them)) headers.set(k, v);
  const yeuCau = new NextRequest(request, { headers });
  const res = await refreshSession(yeuCau, intl(yeuCau));
  ganVaoYeuCau(res, headers, them);
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export const config = {
  // Everything except API routes, Next internals and files with an extension (sitemap.xml, robots.txt, logo.svg...).
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
