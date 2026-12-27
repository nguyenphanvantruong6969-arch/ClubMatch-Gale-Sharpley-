"use server";

import { redirect } from "next/navigation";
import { neonAuth } from "@/lib/auth/neon";
import { fail, type ActionResult } from "@/lib/auth/result";
import { passkeyBat } from "@/lib/passkey/cau_hinh";
import { ghiSuKien } from "@/lib/bao_mat/nhat_ky_bao_mat";

// `_prev` is the previous result passed by useActionState; the action does not need it.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function signOut(_prev: ActionResult | null = null): Promise<ActionResult> {
  const auth = neonAuth();
  if (!auth) return fail("auth.not_configured");
  // PK1: bằng chứng bước hai của phiên này hết hiệu lực cùng phiên (biến chung tắt thì không làm gì; hết hạn sau 8 giờ dù lỗi).
  if (passkeyBat()) {
    // Nạp động: biến chung tắt thì đường đăng xuất không đụng gì tới passkey.
    const [{ nguCanhPasskey }, { xoaBangChung }] = await Promise.all([import("@/lib/passkey/phien"), import("@/lib/passkey/xu_ly")]);
    const pk = await nguCanhPasskey();
    if (pk) await xoaBangChung(pk);
  }
  // ASVS 16.2.1: ai đăng xuất. Đọc trước khi phiên bị đóng; không đọc được thì vẫn đăng xuất.
  const uid = await import("@/lib/auth/phien").then(async (m) => m.idNguoiDung((await m.layToken()) ?? "") ?? undefined, () => undefined);
  const { error } = await auth.signOut();
  ghiSuKien("dang_xuat", error ? "that_bai" : "thanh_cong", { duong: "/sign-out", uid });
  if (error) return fail("auth.failed");
  redirect("/");
}
