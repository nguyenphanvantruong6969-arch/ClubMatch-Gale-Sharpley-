import "server-only";
import { headers } from "next/headers";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/config";
import { chanChuaDongY } from "@/lib/dong_y/chan";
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
  if (!user) return redirect({ href: "/sign-in", locale });
  if (user.canBuocHai) {
    const ve = (await headers()).get("x-duong") ?? "";
    return redirect({ href: { pathname: "/confirm", query: ve ? { ve } : {} }, locale });
  }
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
  return user;
}
