import { cookies } from "next/headers";
import { cauHinhTuMoiTruong, Rest } from "../supabase/rest";

/**
 * Phiên đăng nhập. Bước tài khoản (W2-L2: @supabase/ssr) chưa có, nên tạm đọc access token từ cookie `sb-access-token`;
 * khi W2-L2 vào, CHỈ hàm `layToken` này đổi (đọc cookie của supabase/ssr). Không token = coi như chưa đăng nhập.
 * Token chỉ để gửi lại cho Supabase: RLS mới là ranh giới quyền.
 */
export async function layToken(): Promise<string | null> {
  const t = (await cookies()).get("sb-access-token")?.value ?? "";
  return /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*$/.test(t) ? t : null;
}

/** `sub` của token (chỉ để điền `created_by`; RLS buộc nó bằng `auth.uid()` nên giả cũng vô ích). */
export function idNguoiDung(token: string): string | null {
  try {
    const p = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf-8")) as { sub?: unknown };
    return typeof p.sub === "string" && /^[0-9a-f-]{36}$/.test(p.sub) ? p.sub : null;
  } catch {
    return null;
  }
}

export type Phien = { rest: Rest; token: string; uid: string } | { loi: "chuaCauHinh" | "canDangNhap" };

export async function layPhien(): Promise<Phien> {
  const cfg = cauHinhTuMoiTruong();
  if (!cfg) return { loi: "chuaCauHinh" };
  const token = await layToken();
  const uid = token ? idNguoiDung(token) : null;
  if (!token || !uid) return { loi: "canDangNhap" };
  return { rest: new Rest(cfg, token), token, uid };
}
