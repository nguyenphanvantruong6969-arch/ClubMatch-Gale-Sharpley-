"use server";

import { redirect } from "next/navigation";
import { neonAuth } from "@/lib/auth/neon";
import { fail, type ActionResult } from "@/lib/auth/result";
import { ghiSuKien } from "@/lib/bao_mat/nhat_ky_bao_mat";

// `_prev` is the previous result passed by useActionState; the action does not need it.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function signOut(_prev: ActionResult | null = null): Promise<ActionResult> {
  const auth = neonAuth();
  if (!auth) return fail("auth.not_configured");
  const { error } = await auth.signOut();
  ghiSuKien("dang_xuat", error ? "that_bai" : "thanh_cong");
  if (error) return fail("auth.failed");
  redirect("/");
}
