import "server-only";
import { cache } from "react";
import { cauHinhTuMoiTruong, Rest } from "@/lib/db/rest";
import { emailTrongToken, idNguoiDung } from "./phien";
import { portalFor, type MembershipRow, type Portal } from "./portal";
import { layJwt } from "./token";
import { goiCoNhatKy } from "../bao_mat/goi_co_nhat_ky";

type TruongKem = NonNullable<MembershipRow["truong"]>;
type MembershipQuery = { id: string; role: string; status: string; joined_at: string | null; organization: TruongKem | TruongKem[] | null };

/** Người đang đăng nhập (Neon Auth kiểm phiên rồi mới ký JWT, không chỉ tin cookie) và họ thuộc về đâu. */
export const currentUser = cache(async () => {
  const token = await layJwt();
  const id = token ? idNguoiDung(token) : null;
  const cfg = cauHinhTuMoiTruong();
  if (!token || !id || !cfg) return null;
  const rest = new Rest(cfg, token, goiCoNhatKy());
  const [pa, mem] = await Promise.all([
    rest.rpc<boolean>("is_platform_admin", {}),
    rest.select<MembershipQuery>("membership", `select=id,role,status,joined_at,organization(id,name,slug,status)&user_id=eq.${id}`),
  ]);
  // PK1: phiên chưa qua bước hai thì CSDL từ chối mọi lần đọc: báo riêng, đừng coi là người không thuộc trường nào.
  if ([pa, mem].some((r) => r.errors?.[0]?.code === "can_buoc_hai")) {
    return { id, email: emailTrongToken(token), isPlatformAdmin: false, memberships: [] as MembershipRow[], portal: null, canBuocHai: true };
  }
  const rows: MembershipRow[] = (mem.data ?? []).flatMap((m) => {
    const org = Array.isArray(m.organization) ? m.organization[0] : m.organization;
    return org ? [{ id: m.id, role: m.role, status: m.status, joined_at: m.joined_at, slug: org.slug, truong: org }] : [];
  });
  const isPlatformAdmin = pa.data === true;
  const portal: Portal | null = portalFor(isPlatformAdmin, rows);
  return { id, email: emailTrongToken(token), isPlatformAdmin, memberships: rows, portal, canBuocHai: false };
});
