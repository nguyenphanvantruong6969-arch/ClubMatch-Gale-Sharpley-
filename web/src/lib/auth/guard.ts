import "server-only";
import { cookies, headers } from "next/headers";
import { COOKIE_THIET_BI, docCookieVao } from "@/lib/ma_ca_nhan/cookie";
import { duongQuayLai } from "@/lib/portal/quay_lai";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/config";
import { chanChuaDongY } from "@/lib/dong_y/chan";
import { toiTrangXacNhan } from "@/lib/passkey/toi_xac_nhan";
import { ghiNhoTruong } from "@/lib/hoc_ky/du_lieu";
import { currentUser } from "./session";
import { ghiSuKien } from "@/lib/bao_mat/nhat_ky_bao_mat";

type OrgRoute = "/s/[org]" | "/t/[org]" | "/a/[org]";
const ROLES: Record<OrgRoute, string[]> = {
  "/s/[org]": ["student"],
  "/t/[org]": ["club_staff", "homeroom"],
  "/a/[org]": ["school_admin"],
};

/** Page guard (convenience only: RLS is the real boundary). Not signed in -> sign-in; wrong portal -> the user's own. */
export async function requirePortal(locale: Locale, route: OrgRoute | "/super", org?: string) {
  // PX29: khung chờ hiện trước khi soát đồng ý xong, nên chính trang cũng chờ lần soát đó rồi mới đọc và gửi dữ liệu.
  const [user] = await Promise.all([currentUser(), chanChuaDongY(locale)]);
  if (!user) {
    // LG5: nhớ đường đang mở (proxy ghi `x-duong`) để đăng nhập xong quay lại. Máy từng vào bằng mã thì sang trang nhập mã.
    const ve = duongQuayLai((await headers()).get("x-duong"));
    const maNhanSu = route === "/s/[org]" || route === "/t/[org]";
    const href = maNhanSu && docCookieVao(await cookies(), COOKIE_THIET_BI) ? ("/vao" as const) : ("/sign-in" as const);
    return redirect({ href: ve ? { pathname: href, query: { ve } } : href, locale });
  }
  if (user.canBuocHai) await toiTrangXacNhan(locale);
  const allowed =
    route === "/super"
      ? user.isPlatformAdmin
      : user.memberships.some((m) => m.status === "active" && m.slug === org && ROLES[route].includes(m.role));
  if (!allowed) {
    ghiSuKien("phan_quyen", "tu_choi", { uid: user.id, duong: route });
    const p = user.portal;
    if (!p) return redirect({ href: "/sign-in", locale });
    return redirect({ href: "org" in p ? { pathname: p.route, params: { org: p.org } } : p.route, locale });
  }
  const truong = user.memberships.find((m) => m.status === "active" && m.slug === org)?.truong;
  if (truong?.id) ghiNhoTruong(truong);
  return user;
}
