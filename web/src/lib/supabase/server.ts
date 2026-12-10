import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { publicSupabaseEnv } from "./env";

/** Per-request client acting as the signed-in user (anon key + the user's session cookies): RLS applies. Null if not configured. */
export async function createClient() {
  const store = await cookies(); // always: makes every page that asks for a user dynamic, configured or not
  const env = publicSupabaseEnv();
  if (!env) return null;
  return createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Called from a Server Component (cookies are read-only there). The proxy refreshes the session instead.
        }
      },
    },
  });
}
