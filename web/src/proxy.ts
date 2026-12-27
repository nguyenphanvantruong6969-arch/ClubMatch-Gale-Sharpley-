import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { DOAN_CHUNG } from "./i18n/config";
import { routing } from "./i18n/routing";
import { refreshSession } from "./lib/auth/proxy";
import { dungCsp, ganVaoYeuCau, taoNonce } from "./lib/bao_mat/csp";
import { docCookieMay } from "./lib/bao_mat/ten_cookie";
import { duongChung } from "./lib/ngon_ngu/duong";
import { COOKIE_NGON_NGU, duongDaChon } from "./lib/ngon_ngu/nho";

const intl = createMiddleware(routing);
const VIET_LAI = "x-middleware-rewrite";

/** NN1: next-intl đưa `/hoi-dap` về `/vi/faq` và `/en/faq` về `/en/faq`; ở đây cả hai cùng về `/web/faq`, một cây trang cho hai ngôn ngữ. */
function motCayTrang(yeuCau: NextRequest, res: NextResponse) {
  if (res.status >= 300 && res.status < 400) return;
  const dich = new URL(res.headers.get(VIET_LAI) ?? yeuCau.url, yeuCau.url);
  dich.pathname = duongChung(dich.pathname, DOAN_CHUNG);
  res.headers.delete("x-middleware-next");
  res.headers.set(VIET_LAI, dich.toString());
}

/** NN1: người đã chọn VI hoặc EN thì mở web ở đâu cũng thấy ngôn ngữ đó. */
function theoNgonNguDaChon(request: NextRequest): NextResponse | null {
  const url = new URL(request.url);
  const duong = duongDaChon({
    method: request.method,
    pathname: url.pathname,
    chon: docCookieMay(request.cookies, COOKIE_NGON_NGU),
    accept: request.headers.get("accept"),
    referer: request.headers.get("referer"),
    host: request.headers.get("host"),
  });
  if (!duong) return null;
  url.pathname = duong;
  const res = NextResponse.redirect(url, 307);
  res.headers.set("Cache-Control", "private, no-store");
  res.headers.set("Content-Security-Policy", CSP_TRONG);
  return res;
}

const PHUONG_THUC = ["GET", "HEAD", "POST", "OPTIONS"];
/** AV1: phản hồi không vẽ trang (chuyển hướng, 405) cũng mang CSP. */
const CSP_TRONG = "default-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";

/** Địa chỉ không phải trang mà vẫn tới đây: có dấu chấm (tệp không tồn tại) hoặc dưới /_next. Next sẽ vẽ trang 404 cần nonce. */
const KHONG_PHAI_TRANG = /\.|^\/_next\//;

export default async function proxy(request: NextRequest) {
  // AV1 (ASVS 4.1.4): trang chỉ cần đọc và gửi biểu mẫu (Server Action).
  if (!PHUONG_THUC.includes(request.method)) return new NextResponse(null, { status: 405, headers: { Allow: PHUONG_THUC.join(", "), "Content-Security-Policy": CSP_TRONG } });
  const doi = theoNgonNguDaChon(request);
  if (doi) return doi;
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
  // PK1: trang xác nhận bằng passkey cần biết đường đang mở để quay lại (ghi đè mọi giá trị trình duyệt gửi).
  headers.set("x-duong", new URL(request.url).pathname);
  if (KHONG_PHAI_TRANG.test(new URL(request.url).pathname)) {
    const res404 = NextResponse.next({ request: { headers } });
    res404.headers.set("Content-Security-Policy", csp);
    return res404;
  }
  const yeuCau = new NextRequest(request, { headers });
  const trang = intl(yeuCau);
  motCayTrang(yeuCau, trang);
  const res = await refreshSession(yeuCau, trang);
  ganVaoYeuCau(res, headers, them);
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export const config = {
  // Everything except API routes, Next internals and files with an extension (sitemap.xml, robots.txt, logo.svg...).
  // AV1: và địa chỉ có dấu chấm không phải tệp có thật (tệp thật nhận CSP ở next.config).
  matcher: [
    "/((?!api|_next|_vercel|.*\\..*).*)",
    "/((?!api/|_next/static|_vercel|sw\\.js|sw-quy-tac\\.js|offline\\.html|logo\\.svg|icon-|robots\\.txt|sitemap\\.xml|manifest\\.webmanifest|favicon\\.ico|apple-icon).*(?:\\.|_next/).*)",
  ],
};
