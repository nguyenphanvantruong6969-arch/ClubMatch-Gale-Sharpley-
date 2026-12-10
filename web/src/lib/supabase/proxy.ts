import { createServerClient } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";
import { publicSupabaseEnv } from "./env";

/**
 * Refreshes the Supabase session cookies for this request and copies them (and the no-cache headers the library
 * asks for) onto `response`. Does nothing when Supabase is not configured or the request has no auth cookie.
 */
export async function refreshSession(request: NextRequest, response: NextResponse): Promise<NextResponse> {
  const env = publicSupabaseEnv();
  if (!env) return response;
  if (!request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) return response;
  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list, headers) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
        for (const [k, v] of Object.entries(headers ?? {})) response.headers.set(k, v);
      },
    },
  });
  await supabase.auth.getClaims();
  return response;
}
