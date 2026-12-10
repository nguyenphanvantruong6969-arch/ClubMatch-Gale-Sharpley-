"use server";

import { redirect } from "next/navigation";
import { fail, type ActionResult } from "@/lib/auth/result";
import { createClient } from "@/lib/supabase/server";

export async function signOut(): Promise<ActionResult> {
  const supabase = await createClient();
  if (!supabase) return fail("auth.not_configured");
  const { error } = await supabase.auth.signOut();
  if (error) return fail("auth.failed");
  redirect("/");
}
