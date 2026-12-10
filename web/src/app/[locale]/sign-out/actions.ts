"use server";

import { redirect } from "next/navigation";
import { fail, type ActionResult } from "@/lib/auth/result";
import { createClient } from "@/lib/supabase/server";

// `_prev` is the previous result passed by useActionState; the action does not need it.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function signOut(_prev: ActionResult | null = null): Promise<ActionResult> {
  const supabase = await createClient();
  if (!supabase) return fail("auth.not_configured");
  const { error } = await supabase.auth.signOut();
  if (error) return fail("auth.failed");
  redirect("/");
}
