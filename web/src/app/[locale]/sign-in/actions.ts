"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SITE_URL } from "@/i18n/config";
import { googleFlow, requestOtpFlow, verifyOtpFlow } from "@/lib/auth/flows";
import { fail, type ActionResult } from "@/lib/auth/result";
import { safeNextPath } from "@/lib/auth/safe-next";
import { verifyTurnstile } from "@/lib/auth/turnstile";
import { createClient } from "@/lib/supabase/server";

const text = (fd: FormData, key: string) => {
  const v = fd.get(key);
  return typeof v === "string" ? v : null;
};

async function deps(fd: FormData) {
  const supabase = await createClient();
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || undefined;
  return {
    auth: supabase?.auth ?? null,
    verifyCaptcha: (token: string | null) => verifyTurnstile(token ?? text(fd, "cf-turnstile-response"), { remoteIp: ip }),
  };
}

export async function requestOtp(_prev: ActionResult<{ email: string }> | null, fd: FormData) {
  return requestOtpFlow({ email: text(fd, "email"), captchaToken: text(fd, "cf-turnstile-response") }, await deps(fd));
}

export async function verifyOtp(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const res = await verifyOtpFlow({ email: text(fd, "email"), code: text(fd, "code") }, await deps(fd));
  if (res.ok) redirect(safeNextPath(text(fd, "next"), "/")); // the sign-in page then routes by role
  return res;
}

export async function signInWithGoogle(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? SITE_URL; // our own origin, never the Host header
  const next = safeNextPath(text(fd, "next"), "/");
  const res = await googleFlow(`${origin}/api/auth/callback?next=${encodeURIComponent(next)}`, await deps(fd));
  if (res.ok) redirect(res.data.url);
  return res.ok ? fail("auth.failed") : res;
}
