import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth/safe-next";
import { createClient } from "@/lib/supabase/server";

/** Google (PKCE) comes back here with `?code=`. Only same-origin `next` paths are followed (no open redirect). */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const next = safeNextPath(searchParams.get("next"), "/");
  const code = searchParams.get("code");
  const supabase = await createClient();
  if (code && supabase) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }
  const back = new URL(next, origin);
  back.searchParams.set("auth_error", "1"); // the sign-in page shows `errors.auth.failed`
  return NextResponse.redirect(back);
}
