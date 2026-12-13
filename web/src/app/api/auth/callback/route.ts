import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth/safe-next";
import { neonAuth } from "@/lib/auth/neon";

/** Sentinel: the Neon middleware "redirects to login" here when there is no session; we turn that into `auth_error`. */
const KHONG_PHIEN = "/__khong-phien";

/**
 * Google comes back here (via Neon Auth) with a one-time verifier and a challenge cookie. The Neon middleware swaps
 * them for the session cookie and redirects back here without the verifier; the second visit checks the session with Neon Auth
 * and goes on to `next`. Only same-origin `next` paths are followed (no open redirect).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const next = safeNextPath(searchParams.get("next"), "/");
  const auth = neonAuth();
  const back = new URL(next, origin);
  if (auth) {
    const res = await auth.middleware({ loginUrl: KHONG_PHIEN })(request);
    const loc = res.headers.get("location");
    if (loc && new URL(loc, origin).pathname !== KHONG_PHIEN) return res; // verifier swapped: come back once more
    const { data } = await auth.getSession(); // checks with Neon Auth; cookies it refreshes go on this response
    if (data?.session) return NextResponse.redirect(back);
  }
  back.searchParams.set("auth_error", "1"); // the sign-in page shows `errors.auth.failed`
  return NextResponse.redirect(back);
}
