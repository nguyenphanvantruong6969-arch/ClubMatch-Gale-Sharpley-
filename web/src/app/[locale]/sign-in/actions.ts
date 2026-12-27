"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SITE_URL } from "@/i18n/config";
import { dongPhienCu, tokenPhien } from "@/lib/auth/dong_phien_cu";
import { requestOtpFlow, socialFlow, verifyOtpFlow } from "@/lib/auth/flows";
import { nhaDangBat, type NhaCungCap } from "@/lib/auth/nha_cung_cap";
import { fail, type ActionResult } from "@/lib/auth/result";
import { safeNextPath } from "@/lib/auth/safe-next";
import { verifyTurnstile } from "@/lib/auth/turnstile";
import { neonAuthApi } from "@/lib/auth/neon-api";
import { ghiSuKien } from "@/lib/bao_mat/nhat_ky_bao_mat";

const text = (fd: FormData, key: string) => {
  const v = fd.get(key);
  return typeof v === "string" ? v : null;
};

async function deps(fd: FormData) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || undefined;
  return {
    auth: neonAuthApi(),
    verifyCaptcha: (token: string | null) => verifyTurnstile(token ?? text(fd, "cf-turnstile-response"), { remoteIp: ip }),
  };
}

export async function requestOtp(_prev: ActionResult<{ email: string }> | null, fd: FormData) {
  const res = await requestOtpFlow({ email: text(fd, "email"), captchaToken: text(fd, "cf-turnstile-response") }, await deps(fd));
  ghiSuKien("gui_ma_email", res.ok ? "thanh_cong" : "that_bai", { duong: "/sign-in", lyDo: res.errors[0]?.code });
  return res;
}

export async function verifyOtp(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const cu = await tokenPhien();
  const res = await verifyOtpFlow({ email: text(fd, "email"), code: text(fd, "code") }, await deps(fd));
  ghiSuKien("dang_nhap_ma_email", res.ok ? "thanh_cong" : "that_bai", { duong: "/sign-in", lyDo: res.errors[0]?.code });
  if (res.ok) await dongPhienCu(cu, await tokenPhien()); // ASVS 7.2.4
  if (res.ok) redirect(safeNextPath(text(fd, "next"), "/")); // the sign-in page then routes by role
  return res;
}

/** `provider` do máy chủ đặt ở hai hành động dưới đây, không đọc từ biểu mẫu. */
async function quaNhaCungCap(provider: NhaCungCap, fd: FormData): Promise<ActionResult> {
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? SITE_URL; // our own origin, never the Host header
  const next = safeNextPath(text(fd, "next"), "/");
  const res = await socialFlow(provider, `${origin}/api/auth/callback?cach=${provider}&next=${encodeURIComponent(next)}`, {
    ...(await deps(fd)),
    nhaBat: nhaDangBat(),
  });
  // Đây mới là bước chuyển sang nhà cung cấp; kết quả đăng nhập được ghi ở api/auth/callback.
  if (res.ok) redirect(res.data.url);
  ghiSuKien("dang_nhap_ngoai", "that_bai", { duong: "/sign-in", cach: provider, lyDo: res.errors[0]?.code });
  return res.ok ? fail("auth.failed") : res;
}

export async function signInWithGoogle(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  return quaNhaCungCap("google", fd);
}

export async function signInWithMicrosoft(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  return quaNhaCungCap("microsoft", fd);
}
