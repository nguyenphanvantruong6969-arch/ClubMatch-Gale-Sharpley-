import "server-only";
import { createClient } from "@/lib/supabase/server";
import { portalFor, type MembershipRow, type Portal } from "./portal";

type MembershipQuery = { role: string; status: string; joined_at: string | null; organization: { slug: string } | { slug: string }[] | null };

/** Signed-in user (verified by the Auth server, not just the cookie) and where they belong. */
export async function currentUser() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const [pa, mem] = await Promise.all([
    supabase.rpc("is_platform_admin"),
    supabase.from("membership").select("role,status,joined_at,organization(slug)").eq("user_id", data.user.id),
  ]);
  const rows: MembershipRow[] = ((mem.data ?? []) as unknown as MembershipQuery[]).flatMap((m) => {
    const org = Array.isArray(m.organization) ? m.organization[0] : m.organization;
    return org ? [{ role: m.role, status: m.status, joined_at: m.joined_at, slug: org.slug }] : [];
  });
  const isPlatformAdmin = pa.data === true;
  const portal: Portal | null = portalFor(isPlatformAdmin, rows);
  return { id: data.user.id, email: data.user.email ?? "", isPlatformAdmin, memberships: rows, portal };
}
