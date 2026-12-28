import { cache } from "react";
import { cauHinhTuMoiTruong, Rest } from "../db/rest";
import { layJwt } from "./token";
import { goiCoNhatKy } from "../bao_mat/goi_co_nhat_ky";

/**
 * Phiên đăng nhập (W2-L2, C2): token truy cập là JWT của Neon Auth (cookie `__Secure-neon-auth.*`, proxy làm mới).
 * Token chỉ để gửi lại cho Data API: RLS mới là ranh giới quyền. Không phiên = coi như chưa đăng nhập.
 */
export async function layToken(): Promise<string | null> {
  return layJwt();
}

function claims(token: string): Record<string, unknown> | null {
  try {
    const p = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf-8")) as unknown;
    return p && typeof p === "object" ? (p as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** `sub` của token (chỉ để điền `created_by`; RLS buộc nó bằng `app.uid()` nên giả cũng vô ích). */
export function idNguoiDung(token: string): string | null {
  const sub = claims(token)?.sub;
  return typeof sub === "string" && /^[0-9a-f-]{36}$/.test(sub) ? sub : null;
}

/** Email trong token (chỉ để hiển thị). */
export function emailTrongToken(token: string): string {
  const e = claims(token)?.email;
  return typeof e === "string" ? e : "";
}

export type Phien = { rest: Rest; token: string; uid: string } | { loi: "chuaCauHinh" | "canDangNhap" };

/** QM1-c: một lần mỗi lượt dựng trang (React `cache`), để khung và trang dùng chung một máy khách Data API. */
export const layPhien = cache(async (): Promise<Phien> => {
  const cfg = cauHinhTuMoiTruong();
  if (!cfg) return { loi: "chuaCauHinh" };
  const token = await layToken();
  const uid = token ? idNguoiDung(token) : null;
  if (!token || !uid) return { loi: "canDangNhap" };
  return { rest: new Rest(cfg, token, goiCoNhatKy()), token, uid };
});
