import { NextResponse, type NextRequest } from "next/server";
import { isLocale, DEFAULT_LOCALE } from "@/i18n/config";
import { currentUser } from "@/lib/auth/session";
import { trangCuaToi } from "@/lib/auth/trang_cua_toi";
import { PATHNAMES } from "@/i18n/routes";
import { hrefCong } from "@/lib/portal/dieu_huong";

export const dynamic = "force-dynamic";

/**
 * Cho đầu trang biết người xem đã đăng nhập chưa và trang riêng của họ ở đâu. Trang công khai vẫn tĩnh; chỉ yêu cầu
 * nhỏ này đọc phiên. Không trả email hay vai trò, chỉ một đường dẫn trong site.
 */
export async function GET(request: NextRequest) {
  const l = request.nextUrl.searchParams.get("locale") ?? undefined;
  const locale = isLocale(l) ? l : DEFAULT_LOCALE;
  const user = await currentUser();
  const body = user ? { dangNhap: true, trang: user.canBuocHai ? hrefCong(locale, PATHNAMES["/confirm"][locale]) : trangCuaToi(locale, user.portal) } : { dangNhap: false, trang: null };
  return NextResponse.json(body, { headers: { "Cache-Control": "private, no-store" } });
}
