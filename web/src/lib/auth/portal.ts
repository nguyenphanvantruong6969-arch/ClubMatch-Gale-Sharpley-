export type MembershipRow = { id?: string; role: string; status: string; slug: string; joined_at?: string | null;
  /** Trường của dòng này, đọc kèm trong cùng câu hỏi. */
  truong?: { id: string; name: string; slug: string; status: string };
};

export type Portal =
  | { route: "/super" }
  | { route: "/parent" }
  | { route: "/a/[org]" | "/t/[org]" | "/s/[org]"; org: string };

const ROLE_ROUTE: Record<string, "/a/[org]" | "/t/[org]" | "/s/[org]"> = {
  school_admin: "/a/[org]",
  club_staff: "/t/[org]",
  homeroom: "/t/[org]",
  student: "/s/[org]",
};
const ROLE_ORDER = ["school_admin", "club_staff", "homeroom", "student"];

/** Which portal a signed-in user lands on: platform admin first, then the most powerful ACTIVE role (earliest joined), parent last. */
export function portalFor(isPlatformAdmin: boolean, memberships: MembershipRow[]): Portal | null {
  if (isPlatformAdmin) return { route: "/super" };
  const active = memberships
    .filter((m) => m.status === "active" && m.role in ROLE_ROUTE)
    .sort(
      (a, b) =>
        ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role) ||
        (a.joined_at ?? "").localeCompare(b.joined_at ?? "") ||
        a.slug.localeCompare(b.slug),
    );
  const first = active[0];
  if (first) return { route: ROLE_ROUTE[first.role], org: first.slug };
  // D5: chỉ là phụ huynh (không có vai nào khác đang hoạt động) thì vào trang phụ huynh.
  return memberships.some((m) => m.status === "active" && m.role === "parent") ? { route: "/parent" } : null;
}
