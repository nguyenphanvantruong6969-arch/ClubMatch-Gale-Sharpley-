import { ghiSuKien } from "../bao_mat/nhat_ky_bao_mat";
import { HAN_CHO_MS } from "../bao_mat/han_cho";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export type Fetcher = typeof fetch;

/** AV1 (ASVS 16.3.4): lớp kiểm soát hỏng (không phải người dùng trượt kiểm). */
const hong = () => ghiSuKien("loi_kiem_soat", "that_bai", { duong: "/turnstile", lyDo: "turnstile" });

/**
 * Verifies a Cloudflare Turnstile token on the server. Never trust the browser: the secret stays in the environment.
 * Returns false on any failure (missing token, network error, `success: false`). With no secret configured it
 * fails closed, so a misconfigured deploy cannot silently skip the check.
 */
export async function verifyTurnstile(
  token: string | null | undefined,
  opts: { secret?: string; remoteIp?: string; fetcher?: Fetcher } = {},
): Promise<boolean> {
  const secret = opts.secret ?? process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !token || token.length > 2048) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (opts.remoteIp) body.set("remoteip", opts.remoteIp);
  try {
    const res = await (opts.fetcher ?? fetch)(VERIFY_URL, { method: "POST", body, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(HAN_CHO_MS.xacThuc) });
    if (!res.ok) {
      hong();
      return false;
    }
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch {
    hong();
    return false;
  }
}
