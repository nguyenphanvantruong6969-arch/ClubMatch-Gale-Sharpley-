import "server-only";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/config";
import { currentUser } from "./session";

type OrgRoute = "/s/[org]" | "/t/[org]" | "/a/[org]";
const ROLES: Record<OrgRoute, string[]> = {
  "/s/[org]": ["student"],
  "/t/[org]": ["club_staff", "homeroom"],
  "/a/[org]": ["school_admin"],
};

/** Page guard (convenience only: RLS is the real boundary). Not signed in -> sign-in; wrong portal -> the user's own. */
export async function requirePortal(locale: Locale, route: OrgRoute | "/super", org?: string) {
  const user = await currentUser();
  if (!user) return redirect({ href: "/sign-in", locale });
  const allowed =
    route === "/super"
      ? user.isPlatformAdmin
      : user.memberships.some((m) => m.status === "active" && m.slug === org && ROLES[route].includes(m.role));
  if (!allowed) {
    const p = user.portal;
    if (!p) return redirect({ href: "/sign-in", locale });
    return redirect({ href: "org" in p ? { pathname: p.route, params: { org: p.org } } : p.route, locale });
  }
  return user;
}
