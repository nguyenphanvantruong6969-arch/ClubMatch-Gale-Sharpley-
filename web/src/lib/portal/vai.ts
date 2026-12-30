/** LG3: các cổng một người vào được, trừ cổng đang đứng. Hàm thuần. */
import type { MembershipRow } from "@/lib/auth/portal";

export type MucVai = { vai: "a" | "t" | "s" | "ph"; org: string; duong: string; kemTruong: boolean };
const VAI: Record<string, "a" | "t" | "s" | "ph"> = { school_admin: "a", club_staff: "t", homeroom: "t", student: "s", parent: "ph" };

export function vaiKhac(ds: readonly MembershipRow[], dangO: string): MucVai[] {
  const thay = new Map<string, Omit<MucVai, "kemTruong">>();
  for (const m of ds) {
    const vai = VAI[m.role];
    if (m.status !== "active" || !vai) continue;
    const duong = vai === "ph" ? "/parent" : `/${vai}/${m.slug}`;
    thay.set(duong, { vai, org: m.slug, duong });
  }
  thay.delete(dangO);
  const con = [...thay.values()];
  return con.map((x) => ({ ...x, kemTruong: con.filter((y) => y.vai === x.vai).length > 1 }));
}
