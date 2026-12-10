import { createBrowserClient } from "@supabase/ssr";
import { publicSupabaseEnv } from "./env";

/** Browser client (anon key only; RLS applies). Never import the service-role client from a client component. */
export function createClient() {
  const env = publicSupabaseEnv();
  return env ? createBrowserClient(env.url, env.anonKey) : null;
}
